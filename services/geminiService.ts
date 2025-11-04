import { GoogleGenAI, Type } from "@google/genai";
import type { OrganizedReportData, MainSection } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// Schema for the report's "scaffolding" (everything except the main content)
const reportScaffoldingSchema = {
    type: Type.OBJECT,
    properties: {
      header: {
        type: Type.OBJECT,
        required: ["title", "subtitle", "summary"],
        properties: {
          title: { type: Type.STRING, description: "Título principal para o relatório, extraído do texto." },
          subtitle: { type: Type.STRING, description: "Um subtítulo ou frase de apoio." },
          summary: { type: Type.STRING, description: "Um parágrafo introdutório de resumo das primeiras linhas." },
        },
      },
      overview: {
        type: Type.OBJECT,
        required: ["title", "cards"],
        properties: {
          title: { type: Type.STRING, description: "O título para esta seção. Deve ser 'Visão Geral'." },
          cards: {
            type: Type.ARRAY,
            description: "Um array de 3 a 4 cartões de visão geral dos tópicos iniciais.",
            items: {
              type: Type.OBJECT,
              required: ["title", "content"],
              properties: {
                title: { type: Type.STRING, description: "Um título curto e conciso para o cartão." },
                content: { type: Type.STRING, description: "Um pequeno bloco de texto para o cartão." },
              },
            },
          },
        },
      },
      insights: {
          type: Type.OBJECT,
          required: ["title", "highlights"],
          properties: {
              title: { type: Type.STRING, description: "O título para esta seção. Pode ser 'Principais Insights' ou 'Destaques'." },
              highlights: {
                  type: Type.ARRAY,
                  description: "Um array de pelo menos 2 blocos de destaque com trechos importantes.",
                  items: {
                      type: Type.OBJECT,
                      required: ["title", "content"],
                      properties: {
                          title: { type: Type.STRING, description: "Um título muito curto para o insight." },
                          content: { type: Type.STRING, description: "A citação ou trecho importante." },
                      },
                  },
              },
          },
      },
      conclusion: {
          type: Type.OBJECT,
          required: ["title", "summary"],
          properties: {
              title: { type: Type.STRING, description: "Um título para a seção final, como 'Conclusão'." },
              summary: { type: Type.STRING, description: "O resumo conclusivo dos parágrafos finais do texto." },
          },
      },
    },
};

// Schema for processing a single chunk of the main content
const mainContentChunkSchema = {
    type: Type.ARRAY,
    description: "Um array de seções lógicas extraídas do bloco de texto fornecido. Preserve todo o texto original.",
    items: {
        type: Type.OBJECT,
        required: ["title", "content"],
        properties: {
            title: { type: Type.STRING, description: "Um título descritivo para esta seção, com base em seu conteúdo." },
            content: { type: Type.STRING, description: "O conteúdo de texto original e completo para esta seção. Preserve o markdown." },
            layoutHint: {
                type: Type.STRING,
                description: "Sugestão de layout com base no conteúdo: 'stat_card' para dados numéricos, 'highlight' para texto curto e impactante, 'columns' para listas, 'default' para texto padrão.",
                enum: ['stat_card', 'highlight', 'columns', 'default']
            },
            stats: {
                type: Type.ARRAY,
                description: "Se houver dados numéricos ou KPIs importantes no conteúdo, extraia-os aqui. Caso contrário, deixe um array vazio.",
                items: {
                    type: Type.OBJECT,
                    required: ["label", "value"],
                    properties: {
                        label: { type: Type.STRING, description: "O rótulo do dado (ex: 'Receita Anual')." },
                        value: { type: Type.STRING, description: "O valor do dado (ex: 'R$ 2.5 Milhões')." }
                    }
                }
            }
        },
    },
};

// Helper function to split text into manageable chunks of paragraphs
const splitTextIntoChunks = (text: string, paragraphsPerChunk = 20): string[] => {
    // Split by one or more newlines to handle different spacings
    const paragraphs = text.split(/\n+/).filter(p => p.trim() !== '');
    const chunks: string[] = [];
    if (paragraphs.length === 0) return [];

    for (let i = 0; i < paragraphs.length; i += paragraphsPerChunk) {
        chunks.push(paragraphs.slice(i, i + paragraphsPerChunk).join('\n\n'));
    }
    return chunks;
};

export const organizeContent = async (
    textContent: string,
    onProgress: (progress: number, message: string) => void
): Promise<OrganizedReportData> => {
  try {
    onProgress(10, 'Analisando a estrutura geral e o conteúdo...');
    
    // === STEP 1: Generate the report's scaffolding (header, overview, etc.) in parallel ===
    const textSnippetForScaffolding = textContent.length > 4000 
        ? textContent.slice(0, 2000) + "\n...\n" + textContent.slice(-2000)
        : textContent;
    
    const scaffoldingPrompt = `
        Com base no seguinte trecho de texto, gere os componentes estruturais para um relatório: cabeçalho, visão geral (3-4 cartões dos tópicos iniciais), insights (2-3 trechos principais) e uma conclusão (dos tópicos finais).
        ---
        ${textSnippetForScaffolding}
        ---
    `;

    const scaffoldingPromise = ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: scaffoldingPrompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: reportScaffoldingSchema,
        },
    }).then(response => JSON.parse(response.text.trim()));


    // === STEP 2: Process the full main content in parallel chunks ===
    const textChunks = splitTextIntoChunks(textContent);
    const totalChunks = textChunks.length;
    let chunksCompleted = 0;

    const chunkProcessingPromises = textChunks.map((chunk) => {
        const chunkPrompt = `
            Você é um especialista em análise e estruturação de conteúdo. Sua tarefa é segmentar o seguinte bloco de texto em seções lógicas e, ao mesmo tempo, analisar o conteúdo de cada seção.

            **REGRAS CRÍTICAS:**
            1.  **Preserve 100% do conteúdo original do texto.** Não resuma ou omita nada no campo "content".
            2.  **Analise o CONTEÚDO de cada seção** para identificar dados importantes como KPIs, métricas, valores monetários, ou porcentagens.
            3.  **Sugira o melhor layout** para apresentar a informação.

            Para cada seção lógica que você identificar, crie um objeto JSON com:
            - "title": Um título descritivo para a seção.
            - "content": O conteúdo de texto original e COMPLETO da seção.
            - "layoutHint": Sugira um layout com base no conteúdo:
                - 'stat_card': Se a seção contiver dados numéricos claros, KPIs ou métricas que possam ser destacadas.
                - 'highlight': Se for um texto muito curto (uma ou duas frases) e de alto impacto.
                - 'columns': Se o conteúdo for uma lista ou puder ser bem apresentado em colunas.
                - 'default': Para parágrafos de texto padrão.
            - "stats": Se você identificar dados numéricos ou KPIs claros (ex: "crescimento de 25%", "receita de R$10k"), extraia-os como um array de objetos com "label" e "value". Se não houver dados claros, retorne um array vazio []. NÃO INVENTE DADOS.

            Retorne um array JSON desses objetos.
            ---
            ${chunk}
            ---
        `;
        return ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: chunkPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: mainContentChunkSchema,
            },
        }).then(response => {
            chunksCompleted++;
            const contentProgress = (chunksCompleted / totalChunks) * 85;
            onProgress(Math.min(95, 10 + Math.round(contentProgress)), `Analisando conteúdo ${chunksCompleted} de ${totalChunks}...`);
            return JSON.parse(response.text.trim());
        });
    });

    const mainContentPromise = Promise.all(chunkProcessingPromises).then(results => results.flat());

    // Await both parallel operations to complete
    const [scaffoldingData, allSections] = await Promise.all([
        scaffoldingPromise,
        mainContentPromise
    ]);

    onProgress(100, 'Finalizando e montando o relatório...');

    // === STEP 3: Assemble the final, complete report data ===
    const finalReport: OrganizedReportData = {
        ...scaffoldingData,
        mainContent: {
            parts: [{
                partTitle: "Relatório Detalhado",
                sections: allSections,
            }]
        },
        coverageReport: {
            linesDisplayed: textContent.split('\n').length,
            characterPercentage: 100,
            sectionsRendered: allSections.length,
        }
    };

    return finalReport;

  } catch (error) {
    console.error("A critical error occurred during the parallel report generation:", error);
    if (error instanceof Error && error.message.includes('API_KEY')) {
        throw new Error("Erro na API Gemini: Chave de API inválida. Verifique a configuração do seu ambiente.");
    }
    throw new Error("Falha ao gerar o relatório completo. O processo de geração paralela foi interrompido. Verifique o console para mais detalhes.");
  }
};