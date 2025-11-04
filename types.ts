
export interface OverviewCard {
  title: string;
  content: string;
}

export interface MainSection {
  title: string;
  content: string;
  layoutHint?: 'stat_card' | 'highlight' | 'columns' | 'default';
  stats?: {
    label: string;
    value: string;
  }[];
}

export interface ContentPart {
  partTitle: string; // e.g., "Parte 1"
  sections: MainSection[];
}

export interface Insight {
    title: string;
    content: string;
}

export interface CoverageReport {
  linesDisplayed: number;
  characterPercentage: number;
  sectionsRendered: number;
}

export interface OrganizedReportData {
  header: {
    title: string;
    subtitle: string;
    summary: string;
  };
  overview: {
    title: string; // e.g., "Visão Geral"
    cards: OverviewCard[];
  };
  mainContent: {
    parts: ContentPart[];
  };
  insights: {
    title: string; // e.g., "Principais Insights"
    highlights: Insight[];
  };
  conclusion: {
    title: string;
    summary: string;
  };
  coverageReport: CoverageReport;
}