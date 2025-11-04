

import React, { useState, useEffect, useRef } from 'react';
import { organizeContent } from '../services/geminiService';
import type { OrganizedReportData, MainSection } from '../types';
import { 
    AnalysisIcon,
    ClipboardListIcon,
    LightbulbIcon,
    CheckCircleIcon,
    TrendingUpIcon,
    DollarSignIcon,
    UsersIcon,
    UploadCloudIcon,
    LoadingSpinnerIcon,
} from './icons';
import ChartCard from './ChartCard';
import ReactMarkdown from 'https://esm.sh/react-markdown@9';
import TableOfContents from './TableOfContents';
import ProgressBar from './ProgressBar';

interface TocSection {
  id: string;
  title: string;
  level: number;
}

interface LoadingStateProps {
  progress: number;
  statusText: string;
}

const LoadingState: React.FC<LoadingStateProps> = ({ progress, statusText }) => {
    return (
        <div className="text-center py-20 min-h-screen flex flex-col items-center justify-center bg-background px-4 transition-opacity duration-300">
            <LoadingSpinnerIcon className="w-12 h-12 mx-auto text-primary animate-spin" />
            <h2 className="font-display text-3xl mt-6 text-text-subtitle tracking-tight">Gerando Seu Relatório...</h2>
            <p className="text-text-body/60 mt-2 mb-8 max-w-md h-5">{statusText}</p>
            <div className="w-full max-w-sm">
                <ProgressBar progress={progress} />
            </div>
        </div>
    );
};

// --- Dynamic Section Components & Logic ---

const getIconForStat = (label: string): React.ReactNode => {
    const lowerLabel = label.toLowerCase();
    if (lowerLabel.includes('receita') || lowerLabel.includes('dinheiro') || lowerLabel.includes('valor') || lowerLabel.includes('$')) return <DollarSignIcon className="w-5 h-5" />;
    if (lowerLabel.includes('crescimento') || lowerLabel.includes('aumento') || lowerLabel.includes('tendência') || lowerLabel.includes('%')) return <TrendingUpIcon className="w-5 h-5" />;
    if (lowerLabel.includes('usuário') || lowerLabel.includes('cliente') || lowerLabel.includes('time')) return <UsersIcon className="w-5 h-5" />;
    if (lowerLabel.includes('tarefa') || lowerLabel.includes('plano') || lowerLabel.includes('projeto')) return <ClipboardListIcon className="w-5 h-5" />;
    if (lowerLabel.includes('insight') || lowerLabel.includes('ideia')) return <LightbulbIcon className="w-5 h-5" />;
    return <AnalysisIcon className="w-5 h-5" />;
};

interface StatCardProps {
    icon: React.ReactNode;
    label: string;
    value: string | number;
}
const StatCard: React.FC<StatCardProps> = ({ icon, label, value }) => (
    <div className="bg-white/50 rounded-lg p-3 flex items-center gap-3 border border-black/5" >
        <div className="text-primary">{icon}</div>
        <div>
            <div className="text-sm font-bold text-text-subtitle">{value}</div>
            <div className="text-xs text-text-body/60">{label}</div>
        </div>
    </div>
);

interface DynamicSectionProps {
    sectionIndex: number;
    section: MainSection;
    totalSections: number;
}
const DynamicSection: React.FC<DynamicSectionProps> = ({ sectionIndex, section, totalSections }) => {
    const { title, content, layoutHint, stats } = section;
    const sectionId = `main-section-0-${sectionIndex}`;
    
    // Visual Variation Logic
    const backgroundClasses = ['bg-background', 'bg-bg-alt-1', 'bg-bg-alt-2'];
    const bgClass = backgroundClasses[sectionIndex % backgroundClasses.length];
    const hasMicroBorder = sectionIndex % 3 === 1;
    const isCentered = sectionIndex % 2 === 0;

    const baseClassName = "py-[clamp(3rem,8vh,6rem)]";

    const contentRenderer = (
        <div className={`leading-loose space-y-6 prose max-w-none text-text-body reveal text-[clamp(1rem,1.5vw,1.125rem)]`}>
            <ReactMarkdown components={{
                p: ({node, ...props}) => <p className="mb-4" {...props} />,
                ul: ({node, ...props}) => <ul className="list-disc list-inside space-y-3 pl-4" {...props} />,
                ol: ({node, ...props}) => <ol className="list-decimal list-inside space-y-3 pl-4" {...props} />,
                li: ({node, ...props}) => <li className="pl-2" {...props} />,
                strong: ({node, ...props}) => <strong className="font-bold text-text-subtitle" {...props} />,
            }}>{content}</ReactMarkdown>
        </div>
    );

    const titleRenderer = (
        <h2 className={`font-display tracking-tight text-text-title reveal text-[clamp(2rem,1.5rem+2.5vw,3rem)] ${isCentered ? 'text-center mb-6' : 'mb-8 border-l-4 border-primary pl-4'}`}>
            {title}
        </h2>
    );
    
    const containerClasses = `p-8 md:p-12 rounded-2xl shadow-premium bg-surface ${hasMicroBorder ? 'border-l-4 border-primary' : ''}`;

    return (
         <section id={sectionId} data-section className={`${baseClassName} ${bgClass}`}>
             <div className="max-w-5xl mx-auto">
                {sectionIndex > 0 && <hr className="border-t border-slate-200/80 mb-12 md:mb-16" />}
                <div className={`${layoutHint === 'stat_card' && stats && stats.length > 0 ? '' : containerClasses}`}>
                    {layoutHint === 'stat_card' && stats && stats.length > 0 ? (
                         <>
                            <div className={`flex flex-col md:flex-row md:justify-between md:items-start mb-8 gap-4 ${isCentered ? 'items-center' : ''}`}>
                                <div className="flex-1">{titleRenderer}</div>
                            </div>
                            <div className={`${containerClasses}`}>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8 stagger">
                                    {stats.map((stat, index) => (
                                         <div key={index}>
                                             <StatCard icon={getIconForStat(stat.label)} label={stat.label} value={stat.value} />
                                         </div>
                                    ))}
                                </div>
                                {contentRenderer}
                            </div>
                        </>
                    ) : (
                        <>
                           {titleRenderer}
                           {contentRenderer}
                        </>
                    )}
                </div>
            </div>
        </section>
    );
};


const ReportGenerator: React.FC = () => {
  const [textContent, setTextContent] = useState<string>('');
  const [pageData, setPageData] = useState<OrganizedReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [showPublishSuccess, setShowPublishSuccess] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const reportContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pageData) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        reportContainerRef.current?.querySelectorAll('.reveal, .stagger').forEach(el => el.classList.add('in'));
        return;
    }

    const animationObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in');
                animationObserver.unobserve(entry.target);
            }
        });
    }, { root: null, rootMargin: '0px 0px -10% 0px', threshold: 0.15 });

    const elements = reportContainerRef.current?.querySelectorAll('.reveal, .stagger');
    elements?.forEach(el => animationObserver.observe(el));

    return () => animationObserver.disconnect();
  }, [pageData]);


  useEffect(() => {
    if (!pageData) return;
    if (observer.current) observer.current.disconnect();

    const handleIntersect: IntersectionObserverCallback = (entries) => {
        const visibleSections = entries.filter(entry => entry.isIntersecting);
        if (visibleSections.length > 0) {
          visibleSections.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          setActiveSectionId(visibleSections[0].target.id);
        }
    };
    
    observer.current = new IntersectionObserver(handleIntersect, { rootMargin: "-20% 0px -50% 0px", threshold: 0 });
    const sections = document.querySelectorAll('[data-section]');
    sections.forEach(section => observer.current?.observe(section));

    return () => observer.current?.disconnect();
  }, [pageData]);
  
  useEffect(() => {
    if (!pageData) return;
    const layer1 = document.querySelector('.layer-1') as HTMLElement;
    const layer2 = document.querySelector('.layer-2') as HTMLElement;
    if (!layer1 || !layer2) return;

    const handleScroll = () => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const scrollY = window.scrollY;
        const isMobile = window.innerWidth < 768;
        const speed1 = isMobile ? 0.08 : 0.15;
        const speed2 = isMobile ? 0.04 : 0.08;
        layer1.style.transform = `translateY(${scrollY * speed1}px)`;
        layer2.style.transform = `translateY(${scrollY * speed2}px)`;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pageData]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!textContent.trim()) {
      setError("Por favor, cole algum conteúdo para gerar um relatório.");
      return;
    }

    setLoading(true);
    setError(null);
    setPageData(null);
    setProgress(0);
    setStatusText('Iniciando o processo...');

    try {
        const onProgressUpdate = (p: number, message: string) => {
            setProgress(p);
            setStatusText(message);
        };
        const data = await organizeContent(textContent, onProgressUpdate);
        setTimeout(() => {
            setPageData(data);
            setLoading(false);
        }, 600);
    } catch (e) {
      if (e instanceof Error) setError(e.message);
      else setError('Ocorreu um erro inesperado.');
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!pageData || !document) return;
    const rootElement = document.getElementById('root');
    if (!rootElement) return;

    const sanitizeFilename = (name: string) => name.toLowerCase().replace(/\s+/g, '_').replace(/[^\w-]/g, '');
    const subject = sanitizeFilename(pageData.header.title);
    const filename = `${subject || 'relatorio'}_poweredbyUNICOM.html`;

    let allCss = "";
    document.querySelectorAll('style').forEach(styleEl => {
        allCss += styleEl.innerHTML + '\n';
    });

    const linkPromises = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
        .map(async (linkEl) => {
            try {
                const response = await fetch((linkEl as HTMLLinkElement).href);
                if (response.ok) return await response.text();
            } catch (e) {
                console.error("Could not fetch stylesheet:", (linkEl as HTMLLinkElement).href, e);
            }
            return '';
        });
    
    const linkedCss = await Promise.all(linkPromises);
    allCss += linkedCss.join('\n');

    const clonedRoot = rootElement.cloneNode(true) as HTMLElement;
    
    clonedRoot.querySelectorAll('.reveal.in, .stagger.in').forEach(el => {
        el.classList.remove('in');
    });

    clonedRoot.querySelector('footer')?.remove();

    const reportHtml = clonedRoot.innerHTML;

    const interactionScript = `
    document.addEventListener('DOMContentLoaded', () => {
        // --- Scroll Reveal Animation Logic ---
        ;(function(){
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              document.querySelectorAll('.reveal,.stagger').forEach(el => el.classList.add('in'));
              return;
            }
            const obs = new IntersectionObserver((entries) => {
              entries.forEach(e => {
                if (e.isIntersecting) {
                  e.target.classList.add('in');
                  obs.unobserve(e.target);
                }
              });
            }, { root: null, rootMargin: '0px 0px -10% 0px', threshold: 0.15 });
            document.querySelectorAll('.reveal,.stagger').forEach(el => obs.observe(el));
        })();

        // --- Table of Contents Logic ---
        ;(function(){
            const sections = Array.from(document.querySelectorAll('[data-section]'));
            const navContainer = document.querySelector('aside nav ul');
            if (!sections.length || !navContainer) return;
            const links = Array.from(navContainer.querySelectorAll('a'));
            
            const tocObserver = new IntersectionObserver((entries) => {
                const visibleSections = entries.filter(e => e.isIntersecting).sort((a,b) => b.intersectionRatio - a.intersectionRatio);
                if (!visibleSections.length) return;
                
                const activeId = visibleSections[0].target.id;
                let activeLink = null;
                links.forEach(link => {
                    const isActive = link.getAttribute('href') === '#' + activeId;
                    link.classList.toggle('active', isActive);
                    if (isActive) activeLink = link;
                });

                if (activeLink) {
                    const navRect = navContainer.getBoundingClientRect();
                    const linkRect = activeLink.getBoundingClientRect();
                    if (linkRect.top < navRect.top || linkRect.bottom > navRect.bottom) {
                        const listItem = activeLink.parentElement;
                        if (listItem) {
                           navContainer.scrollTo({
                             top: listItem.offsetTop - navContainer.clientHeight / 2 + listItem.offsetHeight / 2,
                             behavior: 'smooth'
                           });
                        }
                    }
                }
            }, { rootMargin: "-20% 0px -50% 0px", threshold: [0.1, 0.5, 0.9] });
            sections.forEach(section => tocObserver.observe(section));
        })();

        // --- ToC Smooth Scroll on Click ---
        document.querySelectorAll('aside nav ul a').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const id = link.getAttribute('href').substring(1);
                const element = document.getElementById(id);
                if (element) {
                    const yOffset = -120;
                    const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
                    window.scrollTo({ top: y, behavior: 'smooth' });
                }
            });
        });

        // --- Parallax Background Effect ---
        ;(function(){
            const layer1 = document.querySelector('.layer-1');
            const layer2 = document.querySelector('.layer-2');
            if (!layer1 || !layer2) return;
            const handleScroll = () => {
                if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                const scrollY = window.scrollY;
                const isMobile = window.innerWidth < 768;
                const speed1 = isMobile ? 0.08 : 0.15;
                const speed2 = isMobile ? 0.04 : 0.08;
                layer1.style.transform = 'translateY(' + (scrollY * speed1) + 'px)';
                layer2.style.transform = 'translateY(' + (scrollY * speed2) + 'px)';
            };
            window.addEventListener('scroll', handleScroll, { passive: true });
        })();
    });
    `;

    const finalHtml = `
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>${pageData.header.title || 'Relatório'}</title>
            <style>
                ${allCss}
            </style>
        </head>
        <body class="bg-background font-sans text-text-body" style="background-color: #f6f6f6;">
            <div id="root">${reportHtml}</div>
            <script>${interactionScript}<\/script>
        </body>
        </html>
    `;

    const blob = new Blob([finalHtml.trim()], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setShowPublishSuccess(true);
    setTimeout(() => setShowPublishSuccess(false), 3000);
  };


  const renderReport = () => {
    if (!pageData) return null;
    const overviewIcons = [
        <TrendingUpIcon className="w-6 h-6" />, 
        <DollarSignIcon className="w-6 h-6" />, 
        <UsersIcon className="w-6 h-6" />,
        <AnalysisIcon className="w-6 h-6" />
    ];

    const tocSections: TocSection[] = [];
    if (pageData.overview?.title) tocSections.push({ id: 'overview-section', title: pageData.overview.title, level: 1 });
    pageData.mainContent?.parts.forEach((part, partIndex) => {
        if(pageData.mainContent.parts.length > 1) tocSections.push({ id: `part-${partIndex}`, title: part.partTitle, level: 1 });
        part.sections.forEach((section, sectionIndex) => tocSections.push({ id: `main-section-${partIndex}-${sectionIndex}`, title: section.title, level: 2 }));
    });
    if (pageData.insights?.title) tocSections.push({ id: 'insights-section', title: pageData.insights.title, level: 1 });
    if (pageData.conclusion?.title) tocSections.push({ id: 'conclusion-section', title: pageData.conclusion.title, level: 1 });

    return (
      <>
        <div className="parallax-layer layer-1"></div>
        <div className="parallax-layer layer-2"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex gap-12">
            <TableOfContents sections={tocSections} activeSectionId={activeSectionId} />
            <div ref={reportContainerRef} id="report-container" className="relative flex-1 min-w-0">
                
                <header data-section id="header-section" className="relative text-center space-y-6 bg-gradient-to-br from-primary to-secondary rounded-2xl p-8 text-white py-[clamp(4rem,10vh,8rem)]">
                    <h1 className="font-display font-extrabold tracking-tight reveal text-[clamp(2.5rem,1.75rem+3.75vw,4.5rem)]">
                        {pageData.header?.title}
                    </h1>
                    <h2 className="font-sans text-xl text-white/90 reveal">{pageData.header?.subtitle}</h2>
                    <p className="mt-6 max-w-3xl mx-auto leading-relaxed reveal text-white/90 text-[clamp(1.1rem,1rem+0.5vw,1.25rem)]">{pageData.header?.summary}</p>
                </header>

                <section id="overview-section" data-section className="py-[clamp(3rem,8vh,6rem)]">
                     <div className="max-w-5xl mx-auto">
                        <h2 className="font-display font-bold text-text-subtitle mb-8 text-center tracking-tight reveal text-[clamp(2rem,1.5rem+2.5vw,3rem)]">
                            {pageData.overview?.title}
                        </h2>
                        <div className="flex flex-wrap gap-8 stagger items-stretch">
                            {(pageData.overview?.cards || []).map((card, index) => (
                                <div key={index} className="flex-1 flex">
                                    <ChartCard 
                                        title={card.title} 
                                        icon={overviewIcons[index % overviewIcons.length]}
                                        layout={index % 2 === 1 ? 'icon-top' : 'default'}
                                    >
                                        <p>{card.content}</p>
                                    </ChartCard>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <main>
                  {(pageData.mainContent?.parts || []).map((part) => 
                    (part.sections || []).map((section, sectionIndex) => (
                      <DynamicSection 
                          key={`section-0-${sectionIndex}`}
                          sectionIndex={sectionIndex}
                          section={section}
                          totalSections={part.sections.length}
                      />
                    ))
                  )}
                </main>
                
                <section id="insights-section" data-section className="py-[clamp(3rem,8vh,6rem)] bg-bg-alt-2">
                     <div className="max-w-5xl mx-auto">
                        <div className="p-8 md:p-12 rounded-2xl shadow-premium bg-surface">
                            <h2 className="font-display font-bold text-text-title mb-8 tracking-tight reveal text-[clamp(2rem,1.5rem+2.5vw,3rem)]">
                                {pageData.insights?.title}
                            </h2>
                            <div className="grid md:grid-cols-2 gap-x-12 gap-y-8 stagger">
                                {(pageData.insights?.highlights || []).map((insight, index) => (
                                    <div key={index} className="border-l-4 border-secondary pl-6 py-2">
                                        <h3 className="font-display text-xl font-bold text-text-subtitle">{insight.title}</h3>
                                        <p className="mt-2 text-text-body leading-relaxed text-[clamp(1.1rem,1rem+0.5vw,1.25rem)]">"{insight.content}"</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
                
                <section id="conclusion-section" data-section className="relative mt-12 text-center space-y-6 bg-gradient-to-br from-primary to-secondary rounded-2xl p-8 text-white py-[clamp(4rem,10vh,8rem)]">
                    <h2 className="font-display font-bold text-white mb-6 tracking-tight reveal text-[clamp(2rem,1.5rem+2.5vw,3rem)]">
                        {pageData.conclusion?.title}
                    </h2>
                    <div className="text-white/90 leading-loose space-y-4 prose prose-invert max-w-none reveal text-[clamp(1.1rem,1rem+0.5vw,1.25rem)]">
                        <ReactMarkdown>{pageData.conclusion?.summary || ''}</ReactMarkdown>
                    </div>
                </section>

                <footer className="text-center pt-12 text-slate-500 space-y-4">
                    <p className="text-sm">Relatório gerado automaticamente com tecnologia de IA.</p>
                    <div className="flex justify-center">
                        <button 
                            onClick={handlePublish}
                            className="px-6 py-2 text-sm font-semibold text-white bg-primary rounded-full hover:bg-primary/90 transition-colors"
                        >
                            Publicar Página
                        </button>
                    </div>
                </footer>
            </div>
        </div>
      </>
    );
  };
  
  const renderForm = () => (
    <div className="max-w-4xl mx-auto py-24 px-4 sm:px-6 lg:px-8 text-center min-h-screen flex flex-col justify-center">
        <UploadCloudIcon className="w-16 h-16 mx-auto text-primary/30" />
        <h1 className="mt-8 font-display font-extrabold tracking-tight text-text-subtitle sm:text-6xl text-[clamp(2.5rem,1.75rem+3.75vw,4.5rem)]">
            Gerador de Relatórios Automatizado
        </h1>
        <p className="mt-6 max-w-2xl mx-auto leading-8 text-text-body/70 text-[clamp(1.1rem,1rem+0.5vw,1.25rem)]">
            Cole seu texto bruto abaixo e a IA irá transformá-lo em um relatório profissional, bem estruturado e com design elegante.
        </p>
        <form onSubmit={handleSubmit} className="mt-10 w-full">
            <div className="relative">
                <textarea
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    placeholder="Cole seu texto aqui..."
                    className="w-full h-48 p-6 text-base text-slate-800 bg-surface border-2 border-slate-200/80 rounded-2xl shadow-premium focus:ring-2 focus:ring-primary focus:border-primary transition-all duration-300 resize-none"
                    aria-label="Caixa de texto para colar o conteúdo do relatório"
                />
            </div>
            <button
                type="submit"
                disabled={loading}
                className="mt-6 inline-flex items-center justify-center px-12 py-4 border border-transparent text-base font-bold rounded-full shadow-lg text-white bg-gradient-to-r from-primary to-secondary hover:scale-105 transform transition-transform duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {loading ? 'Gerando...' : 'Gerar Relatório'}
            </button>
        </form>
    </div>
  );

  return (
    <div className="w-full bg-background">
      {(() => {
        if (loading) {
          return <LoadingState progress={progress} statusText={statusText} />;
        }
        if (error) {
          return (
            <div className="text-center py-20 min-h-screen flex flex-col items-center justify-center bg-background px-4">
                <h2 className="font-display text-3xl text-red-600">Ocorreu um Erro</h2>
                <p className="text-text-body/60 mt-2 mb-8 max-w-md">{error}</p>
                <button
                    onClick={() => {
                        setError(null);
                        setTextContent('');
                        setPageData(null);
                    }}
                    className="mt-4 inline-flex items-center justify-center px-8 py-3 border border-transparent text-base font-bold rounded-full text-white bg-primary hover:bg-primary/90 transition-colors"
                >
                    Tentar Novamente
                </button>
            </div>
          );
        }
        if (pageData) {
          return renderReport();
        }
        return renderForm();
      })()}
      {showPublishSuccess && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4 animate-fade-in-up" style={{animationDuration: '0.3s'}}>
          <div className="bg-surface rounded-2xl shadow-premium p-8 text-center max-w-sm w-full">
            <CheckCircleIcon className="w-16 h-16 mx-auto text-green-500" />
            <h3 className="font-display text-2xl mt-4">Exportação Concluída</h3>
            <p className="text-slate-600 mt-2">Página exportada com sucesso como arquivo HTML completo.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportGenerator;