import { GoogleGenAI, Type } from "@google/genai";
import { Page, BookStats, Book, Chapter, DesignSystem } from "../types";

const PAGE_SIZE_LIMIT = 1500;
const MAX_CHARACTERS = 2000000;
const TOTAL_PAGES_GOAL = 1000;

export const FONTS = [
  { name: 'Inter', family: 'Inter, sans-serif' },
  { name: 'Space Grotesk', family: 'Space Grotesk, sans-serif' },
  { name: 'Playfair Display', family: 'Playfair Display, serif' },
  { name: 'Outfit', family: 'Outfit, sans-serif' },
  { name: 'Libre Baskerville', family: 'Libre Baskerville, serif' },
  { name: 'Cormorant Garamond', family: 'Cormorant Garamond, serif' },
  { name: 'Montserrat', family: 'Montserrat, sans-serif' },
  { name: 'Anton', family: 'Anton, sans-serif' },
  { name: 'JetBrains Mono', family: 'JetBrains Mono, monospace' },
  { name: 'Syne', family: 'Syne, sans-serif' },
  { name: 'Fraunces', family: 'Fraunces, serif' },
  { name: 'Bricolage Grotesque', family: 'Bricolage Grotesque, sans-serif' }
];

export const DESIGN_SYSTEMS: DesignSystem[] = [
  {
    id: 'cyber-silver',
    name: 'Cyber Silver',
    description: 'Estética futurista com contrastes vibrantes de prata neon sobre preto profundo.',
    primaryColor: '#E2E8F0',
    secondaryColor: '#1A1A1A',
    backgroundColor: '#050505',
    textColor: '#FFFFFF',
    fontFamily: 'Space Grotesk, sans-serif',
    secondaryFontFamily: 'Inter, sans-serif',
    accentColor: '#FFFFFF',
    gradient: 'linear-gradient(135deg, #050505 0%, #E2E8F0 100%)',
    glassMode: true,
    darkMode: { backgroundColor: '#050505', textColor: '#FFFFFF' },
    lightMode: { backgroundColor: '#F8FAFC', textColor: '#0F172A', secondaryColor: '#E2E8F0' }
  },
  {
    id: 'cyber-emerald',
    name: 'Cyber Emerald',
    description: 'Futurismo vibrante com tons de esmeralda e preto profundo.',
    primaryColor: '#10B981',
    secondaryColor: '#064E3B',
    backgroundColor: '#050505',
    textColor: '#FFFFFF',
    fontFamily: 'Space Grotesk, sans-serif',
    secondaryFontFamily: 'Inter, sans-serif',
    accentColor: '#10B981',
    gradient: 'linear-gradient(135deg, #050505 0%, #064E3B 100%)',
    glassMode: true,
    darkMode: { backgroundColor: '#050505', textColor: '#FFFFFF' },
    lightMode: { backgroundColor: '#F0FDF4', textColor: '#064E3B', secondaryColor: '#DCFCE7' }
  },
  {
    id: 'standard-white',
    name: 'Standard White',
    description: 'Minimalismo clássico. Fundo branco puro com tipografia preta e cinza.',
    primaryColor: '#000000',
    secondaryColor: '#F5F5F5',
    backgroundColor: '#FFFFFF',
    textColor: '#1A1A1A',
    fontFamily: 'Inter, sans-serif',
    secondaryFontFamily: 'Playfair Display, serif',
    accentColor: '#000000',
    glassMode: false,
    lightMode: { backgroundColor: '#FFFFFF', textColor: '#1A1A1A' },
    darkMode: { backgroundColor: '#1A1A1A', textColor: '#F5F5F5', secondaryColor: '#2D2D2D' }
  },
  {
    id: 'pdf-dark',
    name: 'PDF Dark',
    description: 'Modo leitura escuro. Tons de cinza profundo para menor cansaço visual.',
    primaryColor: '#FFFFFF',
    secondaryColor: '#2D2D2D',
    backgroundColor: '#1A1A1A',
    textColor: '#E2E8F0',
    fontFamily: 'Inter, sans-serif',
    secondaryFontFamily: 'JetBrains Mono, monospace',
    accentColor: '#FFFFFF',
    glassMode: true,
    darkMode: { backgroundColor: '#1A1A1A', textColor: '#E2E8F0' },
    lightMode: { backgroundColor: '#F1F5F9', textColor: '#1E293B', secondaryColor: '#E2E8F0' }
  },
  {
    id: 'midnight-gold',
    name: 'Midnight Gold',
    description: 'Luxo e sofisticação com preto fosco e detalhes em ouro.',
    primaryColor: '#D4AF37',
    secondaryColor: '#1A1A1B',
    backgroundColor: '#0A0A0B',
    textColor: '#FFFFFF',
    fontFamily: 'Playfair Display, serif',
    secondaryFontFamily: 'Montserrat, sans-serif',
    accentColor: '#D4AF37',
    glassMode: true,
    darkMode: { backgroundColor: '#0A0A0B', textColor: '#FFFFFF' },
    lightMode: { backgroundColor: '#FFFDF5', textColor: '#1A1A1B', secondaryColor: '#F5F5F0' }
  },
  {
    id: 'sunset-glow',
    name: 'Sunset Glow',
    description: 'Cores quentes e gradientes suaves inspirados no pôr do sol.',
    primaryColor: '#FF6B6B',
    secondaryColor: '#4ECDC4',
    backgroundColor: '#1A1A1A',
    textColor: '#FFFFFF',
    fontFamily: 'Outfit, sans-serif',
    secondaryFontFamily: 'Inter, sans-serif',
    accentColor: '#FFE66D',
    gradient: 'linear-gradient(45deg, #FF6B6B, #FFD93D)',
    glassMode: true,
    darkMode: { backgroundColor: '#1A1A1A', textColor: '#FFFFFF' },
    lightMode: { backgroundColor: '#FFF5F5', textColor: '#4A1A1A', secondaryColor: '#FFE3E3' }
  },
  {
    id: 'minimal-slate',
    name: 'Minimal Slate',
    description: 'Limpo, profissional e equilibrado em tons de ardósia.',
    primaryColor: '#334155',
    secondaryColor: '#F8FAFC',
    backgroundColor: '#F1F5F9',
    textColor: '#0F172A',
    fontFamily: 'Inter, sans-serif',
    secondaryFontFamily: 'Inter, sans-serif',
    accentColor: '#334155',
    glassMode: false,
    lightMode: { backgroundColor: '#F1F5F9', textColor: '#0F172A' },
    darkMode: { backgroundColor: '#0F172A', textColor: '#F1F5F9', secondaryColor: '#1E293B' }
  },
  {
    id: 'deep-forest',
    name: 'Deep Forest',
    description: 'Imersão na natureza com verdes profundos e tons terrosos.',
    primaryColor: '#064E3B',
    secondaryColor: '#ECFCCB',
    backgroundColor: '#022C22',
    textColor: '#F0FDF4',
    fontFamily: 'Libre Baskerville, serif',
    secondaryFontFamily: 'Inter, sans-serif',
    accentColor: '#10B981',
    glassMode: true,
    darkMode: { backgroundColor: '#022C22', textColor: '#F0FDF4' },
    lightMode: { backgroundColor: '#F7FEE7', textColor: '#064E3B', secondaryColor: '#ECFCCB' }
  },
  {
    id: 'royal-wine',
    name: 'Royal Wine',
    description: 'Tons de vinho profundo e creme para uma estética clássica e luxuosa.',
    primaryColor: '#722F37',
    secondaryColor: '#F5F5DC',
    backgroundColor: '#2D1B1B',
    textColor: '#F5F5DC',
    fontFamily: 'Cormorant Garamond, serif',
    secondaryFontFamily: 'Inter, sans-serif',
    accentColor: '#722F37',
    glassMode: true,
    darkMode: { backgroundColor: '#2D1B1B', textColor: '#F5F5DC' },
    lightMode: { backgroundColor: '#FFF9F9', textColor: '#722F37', secondaryColor: '#F5F5DC' }
  },
  {
    id: 'earth-brown',
    name: 'Earth Brown',
    description: 'Tons terrosos de marrom e bege, transmitindo estabilidade e conforto.',
    primaryColor: '#4B3621',
    secondaryColor: '#D2B48C',
    backgroundColor: '#2C1E12',
    textColor: '#F5F5DC',
    fontFamily: 'Libre Baskerville, serif',
    secondaryFontFamily: 'Montserrat, sans-serif',
    accentColor: '#D2B48C',
    glassMode: true,
    darkMode: { backgroundColor: '#2C1E12', textColor: '#F5F5DC' },
    lightMode: { backgroundColor: '#FDF5E6', textColor: '#4B3621', secondaryColor: '#D2B48C' }
  },
  {
    id: 'brutalist-neon',
    name: 'Brutalist Neon',
    description: 'Design cru e impactante com tipografia massiva e verde neon.',
    primaryColor: '#00FF00',
    secondaryColor: '#000000',
    backgroundColor: '#000000',
    textColor: '#FFFFFF',
    fontFamily: 'Anton, sans-serif',
    secondaryFontFamily: 'Space Mono, monospace',
    accentColor: '#00FF00',
    glassMode: false,
    darkMode: { backgroundColor: '#000000', textColor: '#FFFFFF' },
    lightMode: { backgroundColor: '#FFFFFF', textColor: '#000000', secondaryColor: '#F0F0F0' }
  },
  {
    id: 'warm-organic',
    name: 'Warm Organic',
    description: 'Tons terrosos e tipografia serifada para uma sensação acolhedora e humana.',
    primaryColor: '#5A5A40',
    secondaryColor: '#F5F5F0',
    backgroundColor: '#F5F5F0',
    textColor: '#1A1A1A',
    fontFamily: 'Libre Baskerville, serif',
    secondaryFontFamily: 'Inter, sans-serif',
    accentColor: '#5A5A40',
    glassMode: false,
    lightMode: { backgroundColor: '#F5F5F0', textColor: '#1A1A1A' },
    darkMode: { backgroundColor: '#1A1A1A', textColor: '#F5F5F0', secondaryColor: '#2D2D2D' }
  }
];

export class BookService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  }

  private generateBackgroundElements(pageNum: number, type: string): any[] {
    const elements: any[] = [];
    const seed = pageNum * 13;
    const random = (s: number) => {
      const x = Math.sin(s) * 10000;
      return x - Math.floor(x);
    };

    // Sophisticated fades and intermediate logic
    // Every 2nd page can be an "inverted" or "high contrast" page
    const isIntermediate = pageNum % 2 === 0;

    if (isIntermediate) {
      elements.push({
        type: 'gradient',
        position: { x: 50, y: 50 },
        scale: 120,
        opacity: 0.15,
        blur: 80
      });
    }

    if (pageNum % 3 === 0) {
      elements.push({
        type: 'gradient',
        position: { x: random(seed) * 100, y: random(seed + 1) * 100 },
        scale: 100,
        opacity: 0.08,
        blur: 100
      });
    }

    if (type === 'cover') {
      elements.push({
        type: 'text',
        content: 'VOZ EM LIVRO',
        position: { x: 85, y: 50 },
        scale: 15,
        opacity: 0.04,
        rotate: 90,
        blur: 8
      });
      elements.push({
        type: 'bubble',
        position: { x: 20, y: 20 },
        scale: 20,
        opacity: 0.03,
        blur: 60
      });
      // Full fade for cover
      elements.push({ type: 'gradient', position: { x: 50, y: 50 }, scale: 150, opacity: 0.15, blur: 80 });
    } else if (type === 'chapter_start') {
      elements.push({
        type: 'bubble',
        position: { x: random(seed) * 100, y: random(seed + 1) * 100 },
        scale: 8 + random(seed + 2) * 12,
        opacity: 0.08,
        blur: 50
      });
      elements.push({
        type: 'line',
        position: { x: 50, y: 50 },
        scale: 150,
        opacity: 0.05,
        rotate: random(seed + 3) * 360
      });
      // Half fade for chapter starts
      elements.push({ type: 'gradient', position: { x: 0, y: 50 }, scale: 100, opacity: 0.1, blur: 60 });
    } else if (type === 'intermediate') {
      elements.push({
        type: 'line',
        position: { x: 50, y: 50 },
        scale: 200,
        opacity: 0.05,
        rotate: random(seed) * 360
      });
    } else {
      // Regular content page
      if (pageNum % 4 === 0) {
        elements.push({
          type: 'line',
          position: { x: random(seed) * 100, y: random(seed + 1) * 100 },
          scale: 80,
          opacity: 0.03,
          rotate: random(seed + 2) * 360
        });
      }
      if (pageNum % 7 === 0) {
        elements.push({
          type: 'bubble',
          position: { x: random(seed + 3) * 100, y: random(seed + 4) * 100 },
          scale: 4 + random(seed + 5) * 6,
          opacity: 0.02,
          blur: 30
        });
      }
      if (pageNum % 10 === 0) {
        elements.push({
          type: 'text',
          content: 'REFLEXÃO',
          position: { x: 10, y: 90 },
          scale: 6,
          opacity: 0.02,
          rotate: -90,
          blur: 4
        });
      }
      // Intermediate page logic: Every 5th page has a special transition background
      // This creates a "fade" effect with colors from the previous page's theme
      if (pageNum % 5 === 0) {
        elements.push({
          type: 'gradient',
          position: { x: 50, y: 50 },
          scale: 120,
          opacity: 0.12,
          blur: 100,
          rotate: random(seed + 6) * 360
        });
      }
    }
    return elements;
  }

  /**
   * Analisa a densidade, impacto e didatismo de um texto.
   */
  async analyzeMetrics(text: string) {
    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{
        role: "user",
        parts: [{
          text: `Analise o seguinte texto e retorne métricas de 0 a 100 para:
          1. Densidade (eficiência de retenção de conteúdo)
          2. Impacto (força das afirmações)
          3. Didatismo (clareza e simplicidade)
          
          Texto: ${text}`
        }]
      }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            density: { type: Type.NUMBER },
            impact: { type: Type.NUMBER },
            didacticism: { type: Type.NUMBER }
          }
        }
      }
    });

    try {
      return JSON.parse(response.text || '{"density": 50, "impact": 50, "didacticism": 50}');
    } catch {
      return { density: 50, impact: 50, didacticism: 50 };
    }
  }

  /**
   * Sugere nomes para capítulos baseados no conteúdo.
   */
  async generateChapters(transcript: string): Promise<Chapter[]> {
    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{
        role: "user",
        parts: [{
          text: `Com base no conteúdo abaixo, divida o livro em 10 capítulos lógicos e dê um título criativo para cada um.
          
          Conteúdo: ${transcript.substring(0, 10000)}`
        }]
      }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING }
            }
          }
        }
      }
    });

    try {
      const titles = JSON.parse(response.text || "[]");
      return titles.map((t: any, i: number) => ({
        id: crypto.randomUUID(),
        title: t.title,
        startPage: i * 100 + 1,
        endPage: (i + 1) * 100
      }));
    } catch {
      return Array.from({ length: 10 }).map((_, i) => ({
        id: crypto.randomUUID(),
        title: `Capítulo ${i + 1}`,
        startPage: i * 100 + 1,
        endPage: (i + 1) * 100
      }));
    }
  }

  /**
   * Processa o conteúdo bruto com FIDELIDADE EXTREMA.
   * Não adiciona NADA que não foi dito. Apenas remove gagueiras e organiza a pontuação.
   */
  async processTranscription(rawText: string): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: "user",
          parts: [{
            text: `Aja como um transcritor de ALTA FIDELIDADE. 
            Sua tarefa é limpar a fala do autor para um livro.
            
            REGRAS ABSOLUTAS:
            1. NÃO ADICIONE NADA: Não invente frases, não adicione conclusões, não "complete" o pensamento.
            2. PALAVRAS EXATAS: Mantenha as palavras que o autor usou.
            3. LIMPEZA: Remova apenas gagueiras (ex: "eu... eu..."), repetições de hesitação e sons de preenchimento (ex: "hã", "ééé").
            4. PONTUAÇÃO E ESTRUTURA: Organize o texto em parágrafos lógicos. Se o texto original tiver formatação Markdown, MANTENHA-A.
            5. SE O TEXTO FOR CURTO: Retorne exatamente a versão limpa do que foi dito.
            6. PRESERVAÇÃO: Se o usuário colou um texto pronto, sua única tarefa é garantir que ele esteja bem formatado e estruturado para um livro, sem alterar o conteúdo.
            
            Texto: ${rawText}`
          }]
        }
      ],
      config: {
        systemInstruction: "Você é um transcritor e organizador de textos literários. Sua missão é organizar o texto em uma estrutura de livro impecável, mantendo 100% da fidelidade ao conteúdo original e preservando qualquer formatação Markdown presente.",
      }
    });

    return response.text || rawText;
  }

  /**
   * Edita o conteúdo do livro baseado em um prompt do usuário.
   */
  async editWithPrompt(book: Book, prompt: string): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: "user",
          parts: [{
            text: `Com base no prompt do usuário: "${prompt}", edite o seguinte conteúdo do livro. 
            Mantenha o estilo original do autor, apenas aplique as edições solicitadas.
            
            REGRAS:
            1. Retorne APENAS o texto completo do livro após a edição.
            2. NÃO use formatação Markdown (asteriscos, negrito, etc).
            3. Mantenha o tom e a voz do autor.
            4. NÃO adicione explicações ou comentários, apenas o texto final.
            
            Conteúdo atual: ${book.transcript}`
          }]
        }
      ]
    });

    return response.text || book.transcript;
  }
  async paginate(text: string, bookTitle: string = "O Grande Mapa"): Promise<Page[]> {
    const pages: Page[] = [];
    let remainingText = text;
    let pageNum = 1;

    const getLayoutVariant = (p: number): 'left' | 'right' | 'center' | 'full' | 'inverted' => {
      const variants: ('left' | 'right' | 'center' | 'full' | 'inverted')[] = ['left', 'right', 'center', 'full', 'inverted'];
      return variants[p % variants.length];
    };

    // 1. Cover Page
    pages.push({ 
      id: 'cover', 
      content: bookTitle, 
      type: 'cover', 
      pageNumber: pageNum++,
      title: bookTitle,
      subtitle: "VOLUME MXXIV / EDIÇÃO ESPECIAL",
      layoutVariant: 'center',
      backgroundElements: this.generateBackgroundElements(1, 'cover')
    });

    // 2. Overview Page
    pages.push({ 
      id: 'overview', 
      content: "Panorama da Obra", 
      type: 'overview', 
      pageNumber: pageNum++,
      title: "Panorama do Mapa",
      subtitle: "ESTRUTURA DA OBRA",
      layoutVariant: 'left',
      backgroundElements: this.generateBackgroundElements(2, 'overview')
    });

    // 3. Index Page
    pages.push({ 
      id: 'index', 
      content: "Índice", 
      type: 'index', 
      pageNumber: pageNum++,
      title: "Índice",
      subtitle: "CONTEÚDO",
      layoutVariant: 'center',
      backgroundElements: this.generateBackgroundElements(3, 'index')
    });

    // 4. Design Guide Page
    pages.push({ 
      id: 'design_guide', 
      content: "Design System", 
      type: 'design_guide', 
      pageNumber: pageNum++,
      title: "Design System",
      subtitle: "BRAND GUIDELINES",
      layoutVariant: 'full',
      backgroundElements: this.generateBackgroundElements(4, 'design_guide')
    });

    while (remainingText.length > 0 && pageNum <= TOTAL_PAGES_GOAL) {
      let splitIndex = PAGE_SIZE_LIMIT;
      
      if (remainingText.length > PAGE_SIZE_LIMIT) {
        // Busca o último ponto final antes do limite para não cortar frases
        const lastPeriod = remainingText.lastIndexOf('.', PAGE_SIZE_LIMIT);
        const lastExclamation = remainingText.lastIndexOf('!', PAGE_SIZE_LIMIT);
        const lastQuestion = remainingText.lastIndexOf('?', PAGE_SIZE_LIMIT);
        
        splitIndex = Math.max(lastPeriod, lastExclamation, lastQuestion);
        
        // Se não achar pontuação num range aceitável, corta no espaço
        if (splitIndex < PAGE_SIZE_LIMIT * 0.7) {
          splitIndex = remainingText.lastIndexOf(' ', PAGE_SIZE_LIMIT);
        }
        
        if (splitIndex <= 0) splitIndex = PAGE_SIZE_LIMIT;
        else splitIndex += 1; // Inclui o ponto
      } else {
        splitIndex = remainingText.length;
      }

      const content = remainingText.substring(0, splitIndex).trim();
      
      // Every 10 pages, add a chapter start or highlight
      if (pageNum % 10 === 0) {
        pages.push({
          id: crypto.randomUUID(),
          type: 'chapter_start',
          content: `Capítulo ${Math.floor(pageNum / 10) + 1}`,
          pageNumber: pageNum++,
          title: "A Gênese da Ilusão",
          subtitle: "A CONSTRUÇÃO DA MATRIZ MODERNA",
          layoutVariant: 'center',
          backgroundElements: this.generateBackgroundElements(pageNum, 'chapter_start')
        });
      }

      // Every 5 pages, add an intermediate page
      if (pageNum % 5 === 0) {
        pages.push({
          id: crypto.randomUUID(),
          type: 'intermediate',
          content: '',
          pageNumber: pageNum++,
          title: "Interlúdio Visual",
          subtitle: "A PAUSA NECESSÁRIA",
          layoutVariant: 'center',
          backgroundElements: this.generateBackgroundElements(pageNum, 'intermediate')
        });
      }

      pages.push({
        id: crypto.randomUUID(),
        content,
        type: 'content',
        pageNumber: pageNum++,
        layoutVariant: getLayoutVariant(pageNum),
        backgroundElements: this.generateBackgroundElements(pageNum, 'content'),
        metrics: { 
          density: 85 + Math.random() * 10, 
          impact: 80 + Math.random() * 15, 
          didacticism: 90 + Math.random() * 5 
        }
      });
      
      remainingText = remainingText.substring(splitIndex).trim();
    }

    return pages;
  }

  calculateStats(text: string, pages: Page[]): BookStats {
    return {
      totalCharacters: text.length,
      totalWords: text.split(/\s+/).filter(w => w.length > 0).length,
      totalLines: text.split('\n').length,
      totalPages: pages.length,
      avgDensity: 85,
      avgImpact: 90,
      avgDidacticism: 95
    };
  }

  /**
   * Exporta em blocos de 25 páginas e um arquivo gigante.
   */
  generateExportFiles(book: Book): { name: string, content: string }[] {
    const files: { name: string, content: string }[] = [];
    
    // Arquivo Gigante
    files.push({
      name: `${book.title}_COMPLETO.md`,
      content: book.pages.map(p => `## Página ${p.pageNumber}\n\n${p.content}`).join('\n\n---\n\n')
    });

    // Blocos de 25 páginas
    const pagesPerFile = 25;
    for (let i = 0; i < book.pages.length; i += pagesPerFile) {
      const chunk = book.pages.slice(i, i + pagesPerFile);
      const fileIndex = Math.floor(i / pagesPerFile) + 1;
      const content = chunk.map(p => `## Página ${p.pageNumber}\n\n${p.content}`).join('\n\n---\n\n');
      files.push({
        name: `Bloco_${fileIndex}_Paginas_${i+1}_a_${i+chunk.length}.md`,
        content
      });
    }

    return files;
  }
}
