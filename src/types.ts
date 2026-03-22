export type ThemeMode = 'dark' | 'light' | 'beige';

export interface DesignSystem {
  id: string;
  name: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  secondaryFontFamily?: string;
  accentColor: string;
  gradient?: string;
  glassMode?: boolean;
  lightMode?: Partial<DesignSystem>;
  darkMode?: Partial<DesignSystem>;
}

export type Orientation = 'portrait' | 'landscape';

export interface Page {
  id: string;
  content: string;
  type: 'content' | 'highlight' | 'manual' | 'cover' | 'index' | 'overview' | 'chapter_start' | 'design_guide' | 'intermediate';
  pageNumber: number;
  title?: string;
  subtitle?: string;
  layoutVariant?: 'left' | 'right' | 'center' | 'full' | 'inverted';
  backgroundElements?: {
    type: 'text' | 'bubble' | 'line' | 'gradient';
    content?: string;
    position: { x: number; y: number };
    scale: number;
    opacity: number;
    rotate?: number;
    blur?: number;
  }[];
  metrics?: {
    density: number; // 0-100
    impact: number; // 0-100
    didacticism: number; // 0-100
  };
}

export interface Chapter {
  id: string;
  title: string;
  startPage: number;
  endPage: number;
}

export interface Book {
  id: string;
  title: string;
  transcript: string;
  pages: Page[];
  chapters: Chapter[];
  theme: ThemeMode;
  designSystemId: string;
  fontFamily?: string;
  secondaryFontFamily?: string;
  orientation: Orientation;
  createdAt: number;
  updatedAt: number;
}

export interface BookStats {
  totalCharacters: number;
  totalWords: number;
  totalLines: number;
  totalPages: number;
  avgDensity: number;
  avgImpact: number;
  avgDidacticism: number;
}

export interface AIStep {
  id: string;
  action: string;
  status: 'pending' | 'completed' | 'error';
}

export interface TranscriptionState {
  currentBookId: string | null;
  books: Book[];
  isRecording: boolean;
  isProcessing: boolean;
  aiSteps: AIStep[];
}
