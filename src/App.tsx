import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  Mic, 
  Square, 
  Book as BookIcon, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Layout, 
  Library, 
  Plus, 
  Trash2, 
  Sparkles, 
  Search,
  Maximize2,
  Menu,
  Share2,
  Play,
  RotateCcw,
  MousePointer2,
  Type,
  Image as ImageIcon,
  MoreVertical,
  X,
  Send,
  Copy,
  Paperclip,
  Sun,
  Moon,
  Smartphone,
  Monitor,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { BookService, DESIGN_SYSTEMS } from './services/bookService';
import { Book, Page, TranscriptionState, ThemeMode, AIStep, DesignSystem, Orientation } from './types';
import { cn } from './lib/utils';

const bookService = new BookService();

export default function App() {
  const [state, setState] = useState<TranscriptionState>(() => {
    const saved = localStorage.getItem('voz-em-livro-state');
    if (saved) return JSON.parse(saved);
    return {
      books: [],
      currentBookId: '',
      isRecording: false,
      isProcessing: false,
      aiSteps: []
    };
  });

  const [view, setView] = useState<'library' | 'canvas'>('library');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [promptInput, setPromptInput] = useState('');
  const [zoom, setZoom] = useState(50);
  const [previewDesignSystemId, setPreviewDesignSystemId] = useState<string | null>(null);
  const [previewPageIndex, setPreviewPageIndex] = useState(0);
  const [previewTheme, setPreviewTheme] = useState<ThemeMode>('dark');
  const [previewOrientation, setPreviewOrientation] = useState<Orientation>('portrait');
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const [showDesignSystems, setShowDesignSystems] = useState(true);
  const [showPagePreviews, setShowPagePreviews] = useState(true);
  const [focusedPageIndex, setFocusedPageIndex] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const zoomTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentBook = useMemo(() => 
    state.books.find(b => b.id === state.currentBookId),
    [state.books, state.currentBookId]
  );

  useEffect(() => {
    if (currentBook) {
      setTheme(currentBook.theme);
      setOrientation(currentBook.orientation);
    }
  }, [currentBook?.id]);

  const stats = useMemo(() => {
    if (!currentBook) return null;
    const chars = currentBook.transcript.length;
    return {
      chars,
      words: currentBook.transcript.split(/\s+/).filter(Boolean).length,
      lines: currentBook.transcript.split('\n').length,
      pages: currentBook.pages.length,
      progress: (chars / 2000000) * 100,
      density: 85,
      impact: 90,
      didacticism: 95
    };
  }, [currentBook]);

  useEffect(() => {
    localStorage.setItem('voz-em-livro-state', JSON.stringify(state));
  }, [state]);

  // Speech Recognition
  const recognitionRef = useRef<any>(null);

  const startRecording = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert('Seu navegador não suporta reconhecimento de voz.');
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = 'pt-BR';

    recognitionRef.current.onresult = (event: any) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          handleNewTranscript(event.results[i][0].transcript);
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
    };

    recognitionRef.current.start();
    setState(prev => ({ ...prev, isRecording: true }));
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setState(prev => ({ ...prev, isRecording: false }));
  };

  const handleNewTranscript = async (text: string) => {
    if (!state.currentBookId) return;

    setState(prev => ({ 
      ...prev, 
      isProcessing: true,
      aiSteps: [
        { id: '1', action: 'Capturando áudio...', status: 'completed' as const }, 
        { id: '2', action: 'Processando com IA...', status: 'pending' as const }
      ]
    }));

    try {
      const processed = await bookService.processTranscription(text);
      
      setState(prev => ({
        ...prev,
        aiSteps: prev.aiSteps.map(s => s.id === '2' ? { ...s, status: 'completed' as const } : s).concat([
          { id: '3', action: 'Revisando quebras de página...', status: 'pending' as const },
          { id: '4', action: 'Gerando páginas...', status: 'pending' as const }
        ])
      }));

      const updatedTranscript = currentBook ? currentBook.transcript + ' ' + processed : processed;
      const newPages = await bookService.paginate(updatedTranscript, currentBook?.title);

      setState(prev => ({
        ...prev,
        isProcessing: false,
        aiSteps: [],
        books: prev.books.map(b => b.id === prev.currentBookId ? {
          ...b,
          transcript: updatedTranscript,
          pages: newPages,
          updatedAt: Date.now()
        } : b)
      }));
    } catch (error) {
      console.error(error);
      setState(prev => ({ ...prev, isProcessing: false, aiSteps: [] }));
    }
  };

  const createNewBook = (dsId?: string) => {
    const newBook: Book = {
      id: crypto.randomUUID(),
      title: 'Novo Livro ' + (state.books.length + 1),
      transcript: '',
      pages: [],
      chapters: [],
      theme: 'dark',
      designSystemId: dsId || 'modern-dark',
      orientation: 'portrait',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    setState(prev => ({
      ...prev,
      books: [newBook, ...prev.books],
      currentBookId: newBook.id
    }));
    setView('canvas');
  };

  const createTestProject = () => {
    const testBook: Book = {
      id: 'test-project-' + Date.now(),
      title: 'Projeto de Teste: 10 Páginas',
      transcript: 'Este é um projeto de teste para avaliar a aplicação de diferentes sistemas de design em um livro de 10 páginas.',
      pages: [
        { id: 't1', type: 'cover', content: '', pageNumber: 1, title: 'A Arte do Design', subtitle: 'EXPLORAÇÃO VISUAL' },
        { id: 't2', type: 'index', content: '', pageNumber: 2, title: 'Sumário' },
        { id: 't3', type: 'content', content: 'Página 3: Introdução ao design system. Cores, fontes e espaçamentos.', pageNumber: 3, title: 'Capítulo 1' },
        { id: 't4', type: 'content', content: 'Página 4: Testando a legibilidade em diferentes temas.', pageNumber: 4, title: 'Capítulo 2' },
        { id: 't5', type: 'intermediate', content: '', pageNumber: 5, title: 'Transição Visual', subtitle: 'A Gênese da Ilusão' },
        { id: 't6', type: 'content', content: 'Página 6: Layouts verticais e horizontais.', pageNumber: 6, title: 'Capítulo 3' },
        { id: 't7', type: 'content', content: 'Página 7: Aplicação de fontes premium.', pageNumber: 7, title: 'Capítulo 4' },
        { id: 't8', type: 'content', content: 'Página 8: Verificando margens e alinhamentos.', pageNumber: 8, title: 'Capítulo 5' },
        { id: 't9', type: 'content', content: 'Página 9: Quase no fim do teste.', pageNumber: 9, title: 'Capítulo 6' },
        { id: 't10', type: 'overview', content: '', pageNumber: 10, title: 'Conclusão' }
      ],
      chapters: [],
      designSystemId: 'royal-wine',
      theme: 'dark',
      orientation: 'portrait',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    
    // Add background elements to test pages
    testBook.pages = testBook.pages.map(p => ({
      ...p,
      backgroundElements: bookService['generateBackgroundElements'](p.pageNumber, p.type)
    }));

    setState(prev => ({
      ...prev,
      books: [testBook, ...prev.books],
      currentBookId: testBook.id
    }));
    setView('canvas');
  };

  const deleteBook = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setState(prev => ({
      ...prev,
      books: prev.books.filter(b => b.id !== id),
      currentBookId: prev.currentBookId === id ? '' : prev.currentBookId
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      if (content.length > 2000000) {
        alert('O arquivo excede o limite de 2 milhões de caracteres.');
        return;
      }
      setPromptInput(content);
    };
    reader.readAsText(file);
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || !currentBook) return;

    const input = promptInput;
    setPromptInput('');
    
    setState(prev => ({ 
      ...prev, 
      isProcessing: true,
      aiSteps: [{ id: 'edit', action: input.length > 100 ? 'Processando texto longo...' : `Executando: ${input}`, status: 'pending' as const }]
    }));

    try {
      // If input is very long, it's likely a full text paste
      const isLargePaste = input.length > 5000;
      
      let editedTranscript: string;
      if (isLargePaste) {
        // For large pastes, we treat it as a new book content or a major addition
        editedTranscript = await bookService.processTranscription(input);
      } else {
        editedTranscript = await bookService.editWithPrompt(currentBook, input);
      }

      const newPages = await bookService.paginate(editedTranscript, currentBook.title);

      setState(prev => ({
        ...prev,
        isProcessing: false,
        aiSteps: [],
        books: prev.books.map(b => b.id === prev.currentBookId ? {
          ...b,
          transcript: editedTranscript,
          pages: newPages,
          updatedAt: Date.now()
        } : b)
      }));
    } catch (error) {
      console.error(error);
      setState(prev => ({ ...prev, isProcessing: false, aiSteps: [] }));
    }
  };

  useEffect(() => {
    const canvas = document.querySelector('.flex-1.relative.overflow-auto');
    if (canvas) {
      const pageHeight = canvas.scrollHeight / (currentBook?.pages.length || 1);
      canvas.scrollTo({ top: focusedPageIndex * pageHeight, behavior: 'smooth' });
    }
  }, [focusedPageIndex, currentBook?.pages.length]);

  const handleZoom = (newZoom: number) => {
    setZoom(newZoom);
    setIsZooming(true);
    if (zoomTimeoutRef.current) clearTimeout(zoomTimeoutRef.current);
    zoomTimeoutRef.current = setTimeout(() => setIsZooming(false), 2000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Could add a toast here
  };
  const applyDesignSystem = (dsId: string, dsTheme?: ThemeMode, dsOrientation?: Orientation) => {
    setState(prev => ({
      ...prev,
      books: prev.books.map(b => b.id === prev.currentBookId ? {
        ...b,
        designSystemId: dsId,
        theme: dsTheme || theme,
        orientation: dsOrientation || orientation,
        updatedAt: Date.now()
      } : b)
    }));
    setPreviewDesignSystemId(null);
  };

  const currentDesignSystem = useMemo(() => 
    DESIGN_SYSTEMS.find(ds => ds.id === currentBook?.designSystemId) || DESIGN_SYSTEMS[0],
    [currentBook]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!previewDesignSystemId) return;
      if (e.key === 'ArrowRight') {
        setPreviewPageIndex(prev => Math.min(prev + 1, 3));
      } else if (e.key === 'ArrowLeft') {
        setPreviewPageIndex(prev => Math.max(prev - 1, 0));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewDesignSystemId]);

  useEffect(() => {
    if (previewScrollRef.current) {
      const pageElement = previewScrollRef.current.children[previewPageIndex] as HTMLElement;
      if (pageElement) {
        previewScrollRef.current.scrollTo({
          left: pageElement.offsetLeft - 48,
          behavior: 'smooth'
        });
      }
    }
  }, [previewPageIndex]);

  const handlePreviewWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      if (e.deltaY > 0) {
        setPreviewPageIndex(prev => Math.min(prev + 1, 3));
      } else {
        setPreviewPageIndex(prev => Math.max(prev - 1, 0));
      }
    }
  };
  const renderPage = useCallback((page: Page, customDs?: DesignSystem, themeOverride?: ThemeMode, orientationOverride?: Orientation) => {
    const baseDs = customDs || currentDesignSystem;
    const currentTheme = themeOverride || theme;
    const currentOrientation = orientationOverride || orientation;

    // Apply theme overrides
    let ds = { ...baseDs };
    if (currentTheme === 'light' && baseDs.lightMode) {
      ds = { ...ds, ...baseDs.lightMode };
    } else if (currentTheme === 'dark' && baseDs.darkMode) {
      ds = { ...ds, ...baseDs.darkMode };
    }

    const bgStyle = ds.gradient ? { background: ds.gradient } : { backgroundColor: ds.backgroundColor };
    const secondaryFont = ds.secondaryFontFamily || ds.fontFamily;
    
    // Variety: Some pages are white/plain even in dark themes for balance
    const isPlainPage = page.type === 'content' && page.pageNumber % 4 === 0;
    const pageBgStyle = isPlainPage ? { backgroundColor: currentTheme === 'dark' ? '#111' : '#fff' } : bgStyle;
    const pageTextColor = isPlainPage ? (currentTheme === 'dark' ? '#eee' : '#111') : ds.textColor;

    const layoutClasses = {
      left: "text-left items-start",
      right: "text-right items-end",
      center: "text-center items-center",
      full: "text-justify items-stretch",
      inverted: "text-left items-start flex-col-reverse"
    }[page.layoutVariant || 'left'];

    const containerClasses = cn(
      "w-full h-full flex flex-col relative overflow-hidden transition-colors duration-500 bg-dotted",
      currentTheme === 'dark' ? "bg-dotted-dark" : "bg-dotted",
      currentOrientation === 'landscape' ? "p-16" : "p-24",
      layoutClasses
    );

    const textStyle = { color: pageTextColor, fontFamily: secondaryFont };
    const titleStyle = { color: pageTextColor, fontFamily: ds.fontFamily };

    const renderBackground = (p: Page, d: DesignSystem) => {
      return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {p.backgroundElements?.map((el, i) => (
            <div 
              key={`bg-el-${p.id}-${i}`}
              className="absolute"
              style={{
                left: `${el.position.x}%`,
                top: `${el.position.y}%`,
                transform: `translate(-50%, -50%) scale(${el.scale / 10}) rotate(${el.rotate || 0}deg)`,
                opacity: el.opacity,
                filter: `blur(${el.blur || 0}px)`,
                backgroundColor: el.type !== 'text' ? d.primaryColor : 'transparent',
                width: el.type === 'line' ? '100%' : (el.type === 'bubble' || el.type === 'gradient' ? '200px' : 'auto'),
                height: el.type === 'line' ? '1px' : (el.type === 'bubble' || el.type === 'gradient' ? '200px' : 'auto'),
                borderRadius: el.type === 'bubble' || el.type === 'gradient' ? '50%' : '0',
                background: el.type === 'gradient' ? `radial-gradient(circle, ${d.primaryColor} 0%, transparent 70%)` : undefined,
                color: el.type === 'text' ? d.primaryColor : 'inherit',
                fontSize: el.type === 'text' ? '20px' : 'inherit',
                fontWeight: 'black',
                whiteSpace: 'nowrap'
              }}
            >
              {el.type === 'text' && el.content}
            </div>
          ))}
        </div>
      );
    };

    switch (page.type) {
      case 'cover':
        return (
          <div className={cn("w-full h-full flex flex-col justify-between p-24 relative overflow-hidden", currentOrientation === 'landscape' ? "p-16" : "p-24")} style={{ ...bgStyle, fontFamily: ds.fontFamily }}>
            {renderBackground(page, ds)}
            <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none" style={{ color: ds.textColor }}>
              <span className={cn("font-black absolute top-1/2 -translate-y-1/2 right-0 whitespace-nowrap uppercase tracking-tighter", currentOrientation === 'landscape' ? "text-[15vw] rotate-0" : "text-[20vw] rotate-90")}>
                {page.title}
              </span>
            </div>
            <div className="z-10">
              <div className="w-16 h-1 mb-12" style={{ backgroundColor: ds.primaryColor }} />
              <h1 className={cn("font-black leading-[0.85] tracking-tighter uppercase mb-8", currentOrientation === 'landscape' ? "text-5xl" : "text-7xl")} style={{ color: ds.textColor }}>
                {page.title?.split(' ').map((word, i) => (
                  <span key={`${word}-${i}`} className="block">{word}</span>
                ))}
              </h1>
              <p className="text-xs font-bold tracking-[0.4em] uppercase opacity-60" style={{ color: ds.textColor, fontFamily: secondaryFont }}>
                {page.subtitle}
              </p>
            </div>
            <div className="z-10 flex justify-between items-end">
              <p className="text-[10px] font-black tracking-[0.2em] uppercase opacity-40" style={{ color: ds.textColor, fontFamily: secondaryFont }}>
                {page.subtitle || 'VOLUME MXXVI / EDIÇÃO LIMITADA'}
              </p>
            </div>
          </div>
        );
      case 'overview':
        return (
          <div className={containerClasses} style={{ ...pageBgStyle, ...titleStyle }}>
            {renderBackground(page, ds)}
            <div className="relative z-10 w-full h-full flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] opacity-50 mb-4" style={textStyle}>{page.subtitle}</span>
              <h2 className={cn("font-black tracking-tighter mb-12 leading-none uppercase", currentOrientation === 'landscape' ? "text-3xl" : "text-5xl")}>{page.title}</h2>
              <div className="w-16 h-[2px] mb-16" style={{ backgroundColor: ds.primaryColor }} />
              
              <div className={cn("grid gap-16 mb-24", currentOrientation === 'landscape' ? "grid-cols-4" : "grid-cols-2")}>
                {[
                  { label: 'Páginas ao Todo', value: stats?.pages || 0 },
                  { label: 'Conteúdo Real', value: stats?.pages ? stats.pages - 4 : 0 },
                  { label: 'Capítulos', value: 10 },
                  { label: 'Densidade', value: `${stats?.density || 0}%` }
                ].map((stat) => (
                  <div key={stat.label} className="border-l border-white/10 pl-6">
                    <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mb-2" style={textStyle}>{stat.label}</p>
                    <p className={cn("font-black tracking-tighter", currentOrientation === 'landscape' ? "text-3xl" : "text-5xl")}>{stat.value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-auto flex items-end justify-between">
                <div>
                  <p className={cn("font-black tracking-tighter leading-none", currentOrientation === 'landscape' ? "text-4xl" : "text-6xl")} style={{ color: ds.primaryColor }}>{stats?.impact || 0}%</p>
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-50 mt-2">Índice de Impacto Literário</p>
                </div>
                <div className="w-24 h-24 rounded-full border-2 border-dashed border-white/10 flex items-center justify-center">
                  <span className="text-[10px] font-black rotate-45 opacity-20">VERIFICADO</span>
                </div>
              </div>
            </div>
          </div>
        );
      case 'index':
        return (
          <div className={containerClasses} style={{ ...pageBgStyle, ...textStyle }}>
            {renderBackground(page, ds)}
            <div className="relative z-10 w-full h-full flex flex-col">
              <div className="flex items-center gap-6 mb-16">
                <div className="w-12 h-[2px]" style={{ backgroundColor: ds.primaryColor }} />
                <h2 className={cn("font-black tracking-tighter uppercase leading-none", currentOrientation === 'landscape' ? "text-3xl" : "text-5xl")} style={titleStyle}>{page.title}</h2>
              </div>
              <div className={cn("flex-1 flex flex-col gap-5 justify-center w-full", currentOrientation === 'landscape' ? "max-w-4xl" : "max-w-2xl")}>
                {[
                  "A Gênese da Ilusão", "O Labirinto Invisível", "A Diluição do Fato", 
                  "O Alvo Silencioso", "O Sequestro da Verdade", "A Névoa Semântica",
                  "O Desfoque Radial", "A Bússola Roubada", "O Daltonismo Ideológico",
                  "A Conveniência da Narrativa"
                ].map((title, i) => (
                  <div key={`${title}-${i}`} className="flex items-end justify-between group cursor-pointer border-b border-white/5 pb-2">
                    <div className="flex items-baseline gap-4">
                      <span className="text-xs font-black opacity-20 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                      <span className="text-lg font-bold group-hover:translate-x-2 transition-transform duration-500">{title}</span>
                    </div>
                    <span className="text-xs font-mono opacity-40" style={textStyle}>{String((i * 100) + 1).padStart(3, '0')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      case 'chapter_start':
        return (
          <div className={cn("w-full h-full p-24 flex flex-col items-center justify-center text-center relative overflow-hidden", currentOrientation === 'landscape' ? "p-16" : "p-24")} style={{ ...bgStyle, color: ds.textColor, fontFamily: ds.fontFamily }}>
            {renderBackground(page, ds)}
            <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center">
              <span className={cn("font-black leading-none", currentOrientation === 'landscape' ? "text-[25vw]" : "text-[40vw]")}>01</span>
            </div>
            <div className="relative z-10 flex flex-col items-center justify-center">
              <span className="text-[11px] font-black uppercase tracking-[0.5em] opacity-50 mb-6" style={{ fontFamily: secondaryFont }}>CAPÍTULO UM</span>
              <h2 className={cn("font-black tracking-tighter mb-8 leading-[0.9] uppercase max-w-lg", currentOrientation === 'landscape' ? "text-5xl" : "text-7xl")}>{page.title}</h2>
              <div className="w-24 h-[3px] mb-10" style={{ backgroundColor: ds.primaryColor }} />
              <p className="text-sm font-bold uppercase tracking-[0.3em] opacity-60 max-w-sm leading-relaxed" style={{ fontFamily: secondaryFont }}>{page.subtitle}</p>
            </div>
          </div>
        );
      case 'intermediate':
        const isDark = theme === 'dark';
        const isBeige = theme === 'beige';
        
        // Get theme-specific colors
        const currentDs = isDark ? { ...ds, ...ds.darkMode } : (isBeige ? ds : { ...ds, ...ds.lightMode });
        
        const bgColor = currentDs.backgroundColor;
        const textColor = currentDs.textColor;
        const fadeColor = currentDs.primaryColor;
        
        const hasGradient = !!ds.gradient;
        
        // Matte background with subtle fade
        // Drastic transition for gradient systems
        const gradientStyle = hasGradient 
          ? `radial-gradient(circle at 50% 50%, ${fadeColor}33 0%, ${bgColor} 50%)`
          : `radial-gradient(circle at 50% 50%, ${fadeColor}11 0%, ${bgColor} 100%)`;

        return (
          <div className={containerClasses} style={{ backgroundColor: bgColor, color: textColor, fontFamily: ds.fontFamily }}>
            {renderBackground(page, ds)}
            <div className="absolute inset-0 pointer-events-none opacity-60" style={{ background: gradientStyle }} />
            <div className="relative z-10 flex flex-col items-center justify-center h-full text-center p-12">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="w-px h-24 mb-16" 
                style={{ backgroundColor: ds.primaryColor }} 
              />
              <motion.h2 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 0.5, scale: 1 }}
                transition={{ duration: 1.2, delay: 0.2 }}
                className={cn("font-black uppercase tracking-[0.8em] leading-none", currentOrientation === 'landscape' ? "text-4xl" : "text-6xl")}
                style={{ color: textColor }}
              >
                {page.title || 'Interlúdio'}
              </motion.h2>
              {page.subtitle && (
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.3 }}
                  transition={{ duration: 1, delay: 0.5 }}
                  className="mt-10 text-[11px] font-bold uppercase tracking-[0.4em] max-w-sm leading-relaxed"
                  style={{ fontFamily: secondaryFont }}
                >
                  {page.subtitle}
                </motion.p>
              )}
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.8 }}
                className="w-12 h-[1px] mt-16 opacity-20" 
                style={{ backgroundColor: textColor }} 
              />
            </div>
          </div>
        );
      case 'design_guide':
        return (
          <div className={containerClasses} style={{ ...bgStyle, color: ds.textColor, ...titleStyle }}>
            {renderBackground(page, ds)}
            <h2 className={cn("font-black tracking-tighter mb-20 uppercase leading-none relative z-10", currentOrientation === 'landscape' ? "text-3xl" : "text-5xl")}>{page.title}</h2>
            <div className={cn("grid gap-20 relative z-10", currentOrientation === 'landscape' ? "grid-cols-3" : "grid-cols-2")}>
              <div className="space-y-12">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-6" style={textStyle}>Cores do Sistema</p>
                  <div className="grid grid-cols-2 gap-6">
                    {[
                      { c: ds.primaryColor, l: 'Primary' },
                      { c: ds.backgroundColor, l: 'Background' },
                      { c: ds.accentColor, l: 'Accent' },
                      { c: ds.textColor, l: 'Text' }
                    ].map((item) => (
                      <div key={item.l} className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl border border-white/10 shadow-xl" style={{ backgroundColor: item.c }} />
                        <div>
                          <p className="text-[9px] font-black uppercase opacity-40" style={textStyle}>{item.l}</p>
                          <p className="text-xs font-mono" style={textStyle}>{item.c}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="space-y-12">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-6" style={textStyle}>Tipografia</p>
                  <div className="space-y-8">
                    <div>
                      <p className="text-4xl font-black tracking-tighter mb-2" style={titleStyle}>{ds.fontFamily.split(',')[0]}</p>
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-40" style={textStyle}>Fonte Principal / Display</p>
                    </div>
                    {ds.secondaryFontFamily && (
                      <div>
                        <p className="text-3xl font-bold tracking-tight mb-2" style={{ fontFamily: ds.secondaryFontFamily }}>{ds.secondaryFontFamily.split(',')[0]}</p>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-40" style={textStyle}>Fonte Secundária / Body</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return (
          <div className={containerClasses} style={{ ...pageBgStyle, ...textStyle }}>
            {renderBackground(page, ds)}
            <div className="relative z-10 w-full h-full flex flex-col">
              <div className="flex justify-between items-center mb-16 opacity-40">
                <span className="text-[10px] font-black uppercase tracking-[0.2em]" style={titleStyle}>{page.title || 'A GÊNESE DA ILUSÃO'}</span>
                <div className="flex-1 h-[1px] bg-current opacity-10 mx-6" />
                <span className="text-xs font-black tabular-nums">{String(page.pageNumber).padStart(2, '0')}</span>
              </div>
              <div className={cn("flex-1 prose prose-invert prose-zinc", currentOrientation === 'landscape' ? "max-w-4xl columns-2 gap-12" : "max-w-2xl")} style={{ color: 'inherit', fontFamily: 'inherit' }}>
                <ReactMarkdown 
                  components={{
                    p: ({ children }) => (
                      <p className="mb-10 text-xl leading-[1.6] font-medium opacity-90 first-letter:text-6xl first-letter:font-black first-letter:float-left first-letter:mr-4 first-letter:mt-2 first-letter:leading-none" style={{ textAlign: page.layoutVariant === 'full' ? 'justify' : 'inherit' }}>
                        {children}
                      </p>
                    ),
                    h1: ({ children }) => <h1 className="text-4xl font-black mb-8 uppercase tracking-tighter" style={titleStyle}>{children}</h1>,
                    h2: ({ children }) => <h2 className="text-3xl font-black mb-6 uppercase tracking-tighter" style={titleStyle}>{children}</h2>,
                    h3: ({ children }) => <h3 className="text-2xl font-black mb-4 uppercase tracking-tighter" style={titleStyle}>{children}</h3>,
                  }}
                >
                  {page.content}
                </ReactMarkdown>
              </div>
              <div className="mt-auto pt-12 flex justify-between items-end">
                <div className="w-12 h-12 rounded-full border border-current opacity-10 flex items-center justify-center">
                  <span className="text-[8px] font-black rotate-12">ORIGINAL</span>
                </div>
                <span className="text-[10px] font-black tracking-widest opacity-30 tabular-nums" style={titleStyle}>
                  PAG. {String(page.pageNumber).padStart(3, '0')}
                </span>
              </div>
            </div>
          </div>
        );
    }
  }, [currentBook, currentDesignSystem, stats, theme, orientation]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#050505] font-sans text-zinc-100">
      {/* Background Grid */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-0" 
           style={{ 
             backgroundImage: `
               linear-gradient(to right, #ffffff 1px, transparent 1px),
               linear-gradient(to bottom, #ffffff 1px, transparent 1px)
             `,
             backgroundSize: '40px 40px'
           }} />
      <div className="fixed inset-0 pointer-events-none opacity-[0.02] z-0" 
           style={{ 
             backgroundImage: `
               linear-gradient(to right, #ffffff 1px, transparent 1px),
               linear-gradient(to bottom, #ffffff 1px, transparent 1px)
             `,
             backgroundSize: '200px 200px'
           }} />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 border-b border-white/5 bg-black/50 backdrop-blur-xl z-50 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setView('library')}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-zinc-100">
              {currentBook?.title || 'Voz em Livro'}
            </span>
            <span className="text-[10px] text-zinc-500 uppercase tracking-widest">
              {view === 'library' ? 'Biblioteca' : 'Canvas de Edição'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full text-xs font-medium transition-all">
            <Play className="w-3 h-3" />
            <span>Visualizar</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-xs font-medium transition-all">
            <Download className="w-3 h-3" />
            <span>Exportar</span>
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full text-xs font-medium transition-all">
            <Share2 className="w-3 h-3" />
            <span>Compartilhar</span>
          </button>
          <button 
            onClick={() => setTheme(prev => prev === 'dark' ? 'light' : (prev === 'light' ? 'beige' : 'dark'))}
            className="p-2 hover:bg-white/5 rounded-full text-zinc-400 transition-colors flex items-center justify-center"
            title="Mudar Tema"
          >
            {theme === 'dark' ? <Moon className="w-4 h-4" /> : (theme === 'light' ? <Sun className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />)}
          </button>
          <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 p-[1px]">
            <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-[10px] font-bold">
              JM
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative mt-16 overflow-hidden">
        <AnimatePresence mode="wait">
          {view === 'library' ? (
            <motion.div 
              key="library"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full overflow-y-auto p-12"
            >
              <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-12">
                  <div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">Sua Biblioteca</h1>
                    <p className="text-zinc-500">Gerencie seus projetos literários e comece novas jornadas.</p>
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={createTestProject}
                      className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl transition-all border border-white/10"
                    >
                      <Layout className="w-5 h-5" />
                      <span>Projeto de Teste</span>
                    </button>
                    <button 
                      onClick={() => createNewBook()}
                      className="flex items-center gap-2 px-6 py-3 bg-white hover:bg-zinc-200 text-black font-bold rounded-xl transition-all shadow-lg"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Novo Livro</span>
                    </button>
                  </div>
                </div>

                <div className="mb-16">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600 block mb-8">Escolha um Design System para começar</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {DESIGN_SYSTEMS.slice(0, 4).map(ds => (
                      <div 
                        key={`kanban-${ds.id}`}
                        onClick={() => createNewBook(ds.id)}
                        className="group relative aspect-[3/4] rounded-[2rem] overflow-hidden cursor-pointer bg-zinc-900 border border-white/5 hover:border-white/20 transition-all"
                      >
                        <div className="absolute inset-0 opacity-40 group-hover:opacity-60 transition-opacity" style={{ background: ds.gradient || ds.backgroundColor }} />
                        <div className="absolute inset-0 p-8 flex flex-col justify-end">
                          <div className="mb-4">
                            <div className="w-8 h-1 bg-white/40 mb-4" />
                            <h3 className="text-xl font-black uppercase tracking-tighter leading-none" style={{ color: ds.textColor, fontFamily: ds.fontFamily }}>{ds.name}</h3>
                          </div>
                          <p className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-6" style={{ color: ds.textColor }}>{ds.description?.slice(0, 60)}...</p>
                          <div className="flex gap-2">
                            <div className="w-6 h-6 rounded-full border border-white/20" style={{ backgroundColor: ds.primaryColor }} />
                            <div className="w-6 h-6 rounded-full border border-white/20" style={{ backgroundColor: ds.accentColor }} />
                          </div>
                        </div>
                        <div className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100">
                          <ArrowRight className="w-5 h-5" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600 block mb-8">Seus Projetos</span>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {state.books.map(book => (
                    <div 
                      key={book.id}
                      onClick={() => {
                        setState(prev => ({ ...prev, currentBookId: book.id }));
                        setView('canvas');
                      }}
                      className="group relative bg-zinc-900/50 border border-white/5 rounded-2xl p-6 hover:border-white/20 transition-all cursor-pointer"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-16 bg-zinc-800 rounded shadow-lg flex items-center justify-center">
                          <BookIcon className="w-6 h-6 text-zinc-600" />
                        </div>
                        <button 
                          onClick={(e) => deleteBook(book.id, e)}
                          className="p-2 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-500 rounded-lg transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <h3 className="text-lg font-bold mb-1">{book.title}</h3>
                      <p className="text-xs text-zinc-500 mb-4">
                        {book.pages.length} páginas • Atualizado {new Date(book.updatedAt).toLocaleDateString()}
                      </p>
                        <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
                          <div 
                            className="bg-white h-full transition-all" 
                            style={{ width: `${Math.min((book.transcript.length / 2000000) * 100, 100)}%` }} 
                          />
                        </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="h-full w-full relative overflow-hidden flex bg-[#050505]">
              {/* Canvas Area */}
              <div 
                className={cn(
                  "flex-1 relative overflow-auto p-24 custom-scrollbar scroll-smooth transition-all duration-700",
                  previewDesignSystemId && "blur-xl scale-[0.95] opacity-30"
                )}
                onWheel={(e) => {
                  if (e.shiftKey) {
                    const delta = e.deltaY > 0 ? -5 : 5;
                    handleZoom(Math.min(200, Math.max(25, zoom + delta)));
                    return;
                  }
                  
                  // Smooth snapping logic
                  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    e.preventDefault();
                    if (e.deltaY > 0) {
                      setFocusedPageIndex(prev => Math.min(prev + 1, (currentBook?.pages.length || 1) - 1));
                    } else {
                      setFocusedPageIndex(prev => Math.max(prev - 1, 0));
                    }
                  }
                }}
                onScroll={(e) => {
                  const target = e.currentTarget;
                  const pageHeight = target.scrollHeight / (currentBook?.pages.length || 1);
                  const index = Math.round(target.scrollTop / pageHeight);
                  if (index !== focusedPageIndex && Math.abs(target.scrollTop - focusedPageIndex * pageHeight) > 100) {
                    setFocusedPageIndex(index);
                  }
                }}
              >
                <div 
                  className="flex flex-col items-center justify-start gap-32 min-h-full transition-transform duration-500 origin-top pt-32 pb-96"
                  style={{ transform: `scale(${zoom / 100})` }}
                >
                  {/* PDF Pages on Canvas */}
                  <div className="flex flex-col gap-24 pb-64">
                    <AnimatePresence mode="popLayout">
                      {currentBook?.pages.map((page, idx) => (
                        <motion.div
                          key={page.id}
                          initial={{ opacity: 0, y: 50, scale: 0.95 }}
                          animate={{ 
                            opacity: focusedPageIndex === idx ? 1 : 0.3,
                            scale: focusedPageIndex === idx ? 1 : 0.9,
                            y: 0,
                            filter: focusedPageIndex === idx ? 'blur(0px)' : 'blur(8px)',
                          }}
                          exit={{ opacity: 0, scale: 0.9, y: -50 }}
                          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
                          className={cn(
                            "shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] rounded-sm relative overflow-hidden transition-all duration-500",
                            orientation === 'landscape' ? "w-[1100px] aspect-[1.41/1]" : "w-[850px] aspect-[1/1.41]",
                            focusedPageIndex === idx && "ring-1 ring-white/20"
                          )}
                        >
                          {focusedPageIndex === idx && (
                            <div className="absolute inset-0 pointer-events-none z-50">
                              <div className="absolute inset-0 border-[1px] border-white/10 rounded-sm animate-spin-slow" />
                              <div className="absolute inset-0 border-[1px] border-white/5 rounded-sm animate-border-glow" />
                            </div>
                          )}
                          <div className="relative z-10 w-full h-full">
                            {renderPage(page)}
                          </div>
                      </motion.div>
                    ))}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Floating Sidebar (Left) - Design Systems */}
              <AnimatePresence>
                {showDesignSystems && (
                  <motion.div 
                    initial={{ x: -100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -100, opacity: 0 }}
                    className="absolute top-24 left-8 bottom-32 w-72 z-40 flex flex-col"
                  >
                    <div className="glass rounded-[2.5rem] flex-1 flex flex-col overflow-hidden">
                      <div className="p-8 pb-4 flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Design Systems</span>
                        <button 
                          onClick={() => setShowDesignSystems(false)}
                          className="p-2 hover:bg-white/5 rounded-full text-zinc-600 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                        {DESIGN_SYSTEMS.map(ds => (
                          <motion.button 
                            key={ds.id}
                            whileHover={{ scale: 1.02, x: 4 }}
                            whileTap={{ scale: 0.98 }}
                            animate={{ 
                              scale: currentBook?.designSystemId === ds.id ? 1.02 : 1,
                              x: currentBook?.designSystemId === ds.id ? 8 : 0,
                              opacity: currentBook?.designSystemId === ds.id ? 1 : 0.7
                            }}
                            onClick={() => setPreviewDesignSystemId(ds.id)}
                            className={cn(
                              "w-full h-20 rounded-2xl border transition-all relative overflow-hidden group glass-hover",
                              currentBook?.designSystemId === ds.id ? "border-white/40 ring-1 ring-white/20 shadow-2xl shadow-white/10" : "border-white/5"
                            )}
                            style={{ background: ds.gradient || ds.backgroundColor }}
                          >
                            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/10 transition-all duration-500" />
                            <div className="relative z-10 p-4 flex flex-col items-start justify-center h-full">
                              <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: ds.textColor }}>{ds.name}</span>
                              <div className="flex gap-1 mt-1.5">
                                <div className="w-2 h-2 rounded-full shadow-sm" style={{ backgroundColor: ds.primaryColor }} />
                                <div className="w-2 h-2 rounded-full shadow-sm" style={{ backgroundColor: ds.accentColor }} />
                              </div>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Floating Sidebar (Right) - Page Previews */}
              <AnimatePresence>
                {showPagePreviews && (
                  <motion.div 
                    initial={{ x: 100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: 100, opacity: 0 }}
                    className="absolute top-24 right-8 bottom-32 w-64 z-40 flex flex-col"
                  >
                    <div className="glass rounded-[2.5rem] flex-1 flex flex-col overflow-hidden">
                      <div className="p-8 pb-4 flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">Páginas</span>
                          <div className="flex gap-2 mt-2">
                            <button 
                              onClick={() => setOrientation('portrait')}
                              className={cn("p-1.5 rounded-md transition-all", orientation === 'portrait' ? "bg-white text-black" : "bg-white/5 text-zinc-600 hover:text-zinc-400")}
                            >
                              <Smartphone className="w-3 h-3" />
                            </button>
                            <button 
                              onClick={() => setOrientation('landscape')}
                              className={cn("p-1.5 rounded-md transition-all", orientation === 'landscape' ? "bg-white text-black" : "bg-white/5 text-zinc-600 hover:text-zinc-400")}
                            >
                              <Monitor className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <button 
                          onClick={() => setShowPagePreviews(false)}
                          className="p-2 hover:bg-white/5 rounded-full text-zinc-600 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
                        {currentBook?.pages.map((page, idx) => (
                          <motion.button 
                            key={page.id}
                            whileHover={{ scale: 1.05, x: -4 }}
                            whileTap={{ scale: 0.95 }}
                            animate={{ 
                              scale: focusedPageIndex === idx ? 1.15 : 0.85,
                              x: focusedPageIndex === idx ? -12 : 0,
                              opacity: focusedPageIndex === idx ? 1 : 0.4,
                              filter: focusedPageIndex === idx ? 'blur(0px)' : 'blur(1px)'
                            }}
                            onClick={() => {
                              const canvas = document.querySelector('.flex-1.relative.overflow-auto');
                              if (canvas) {
                                const pageHeight = canvas.scrollHeight / currentBook.pages.length;
                                canvas.scrollTo({ top: idx * pageHeight, behavior: 'smooth' });
                              }
                            }}
                            className={cn(
                              "w-full rounded-xl border transition-all relative overflow-hidden group shadow-2xl",
                              orientation === 'landscape' ? "aspect-[1.41/1]" : "aspect-[1/1.41]",
                              focusedPageIndex === idx ? "border-white/40 ring-2 ring-white/20" : "border-white/5"
                            )}
                          >
                            <div className="absolute inset-0 scale-[0.2] origin-top-left w-[500%] h-[500%] pointer-events-none">
                              {renderPage(page)}
                            </div>
                            <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-md px-2 py-1 rounded-lg text-[9px] font-black text-white">
                              {idx + 1}
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Toggle Design Systems Button */}
              {!showDesignSystems && (
                <button 
                  onClick={() => setShowDesignSystems(true)}
                  className="absolute top-24 left-8 w-12 h-12 glass rounded-2xl flex items-center justify-center z-40 hover:bg-white/10 transition-all"
                >
                  <Layout className="w-5 h-5 text-zinc-400" />
                </button>
              )}

              {/* Bottom Input Bar - Centralized & Glassmorphic */}
              <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-full max-w-2xl z-40 px-6">
                <div className="glass rounded-[2.5rem] p-3 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)]">
                  <form onSubmit={handlePromptSubmit} className="flex items-end gap-3">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileUpload} 
                      className="hidden" 
                      accept=".txt,.md"
                    />
                    <button 
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white/5 hover:bg-white/10 text-zinc-500 transition-all flex-shrink-0"
                    >
                      <Paperclip className="w-5 h-5" />
                    </button>
                    
                    <div className="flex-1 relative min-h-[48px] flex items-center">
                      <textarea 
                        value={promptInput}
                        onChange={(e) => setPromptInput(e.target.value)}
                        placeholder="Cole seu texto (até 2M chars) ou instrua a IA..."
                        rows={1}
                        className="w-full bg-transparent border-none focus:ring-0 text-sm py-3 px-4 placeholder:text-zinc-600 text-zinc-200 resize-none max-h-48 custom-scrollbar"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handlePromptSubmit(e as any);
                          }
                        }}
                      />
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button 
                        type="button"
                        onClick={state.isRecording ? stopRecording : startRecording}
                        className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center transition-all",
                          state.isRecording ? "bg-red-500 text-white animate-pulse" : "bg-white/5 hover:bg-white/10 text-zinc-500"
                        )}
                      >
                        {state.isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                      </button>
                      <button type="submit" className="w-12 h-12 bg-white text-black rounded-2xl hover:bg-zinc-200 transition-all shadow-lg flex items-center justify-center">
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Bottom Right Stats */}
              <div className="absolute bottom-12 right-12 flex items-center gap-6 z-40">
                <AnimatePresence>
                  {(isZooming || zoom !== 50) && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="flex items-center glass rounded-full p-1.5"
                    >
                      <button onClick={() => handleZoom(Math.max(25, zoom - 10))} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-3 text-[11px] font-black text-zinc-100 min-w-[48px] text-center">{zoom}%</span>
                      <button onClick={() => handleZoom(Math.min(200, zoom + 10))} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
                {!showPagePreviews && (
                  <button 
                    onClick={() => setShowPagePreviews(true)}
                    className="w-12 h-12 glass rounded-2xl flex items-center justify-center hover:bg-white/10 transition-all"
                  >
                    <BookIcon className="w-5 h-5 text-zinc-400" />
                  </button>
                )}
              </div>
            </div>
          )}
          {/* Design System Preview Overlay */}
          <AnimatePresence>
            {previewDesignSystemId && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center p-12 bg-black/60 backdrop-blur-md"
                onClick={() => setPreviewDesignSystemId(null)}
              >
                  <motion.div 
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="glass border border-white/10 rounded-[2.5rem] overflow-hidden max-w-7xl w-full flex shadow-2xl h-[85vh] backdrop-blur-2xl"
                    onClick={e => e.stopPropagation()}
                  >
                    {/* Preview Pages */}
                    <div className="flex-1 bg-black/20 p-12 flex flex-col items-center justify-center relative overflow-hidden">
                      <div 
                        ref={previewScrollRef}
                        onWheel={handlePreviewWheel}
                        className="flex items-center justify-start gap-12 overflow-x-hidden w-full h-full px-12"
                      >
                        {(() => {
                          const ds = DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!;
                          const previewPages: Page[] = [
                            { id: 'p1', type: 'cover', content: '', pageNumber: 1, title: currentBook?.title || 'Título do Livro', subtitle: 'AUTOR EXEMPLO' },
                            { id: 'p2', type: 'index', content: '', pageNumber: 2, title: 'Sumário' },
                            { id: 'p3', type: 'content', content: 'Este é um exemplo de como o texto do seu livro será apresentado neste sistema de design. A tipografia e as cores foram cuidadosamente selecionadas para proporcionar a melhor experiência de leitura.', pageNumber: 3, title: 'Capítulo 1: O Início' },
                            { id: 'p4', type: 'design_guide', content: '', pageNumber: 4, title: 'Guia de Estilo' }
                          ];
                          return previewPages.map((p, idx) => (
                            <div 
                              key={p.id} 
                              className={cn(
                                "shadow-2xl rounded-lg overflow-hidden flex-shrink-0 transition-all duration-500",
                                previewOrientation === 'landscape' ? "w-[600px] aspect-[1.41/1]" : "w-[350px] aspect-[1/1.41]",
                                previewPageIndex === idx ? "scale-100 opacity-100" : "scale-90 opacity-40 grayscale"
                              )}
                              onClick={() => setPreviewPageIndex(idx)}
                            >
                              {renderPage(p, ds, previewTheme, previewOrientation)}
                            </div>
                          ));
                        })()}
                      </div>

                      {/* Page Indicator */}
                      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-3 glass px-4 py-2 rounded-full">
                        {[0, 1, 2, 3].map(i => (
                          <button 
                            key={`preview-dot-${i}`}
                            onClick={() => setPreviewPageIndex(i)}
                            className={cn(
                              "w-2 h-2 rounded-full transition-all",
                              previewPageIndex === i ? "bg-white w-6" : "bg-white/20 hover:bg-white/40"
                            )}
                          />
                        ))}
                        <span className="text-[10px] font-black ml-2 text-zinc-400">PÁGINA {previewPageIndex + 1} DE 4</span>
                      </div>

                      {/* Navigation Arrows */}
                      <button 
                        onClick={() => setPreviewPageIndex(prev => Math.max(0, prev - 1))}
                        className={cn("absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 glass rounded-full flex items-center justify-center hover:bg-white/10 transition-all", previewPageIndex === 0 && "opacity-0 pointer-events-none")}
                      >
                        <ChevronLeft className="w-6 h-6" />
                      </button>
                      <button 
                        onClick={() => setPreviewPageIndex(prev => Math.min(3, prev + 1))}
                        className={cn("absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 glass rounded-full flex items-center justify-center hover:bg-white/10 transition-all", previewPageIndex === 3 && "opacity-0 pointer-events-none")}
                      >
                        <ChevronRight className="w-6 h-6" />
                      </button>
                    </div>

                    {/* Info & Actions */}
                    <div className="w-[400px] p-12 flex flex-col justify-between border-l border-white/5 bg-black/40 backdrop-blur-xl overflow-y-auto custom-scrollbar">
                      <div className="space-y-10">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl" style={{ background: DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!.gradient || DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!.backgroundColor }}>
                            <Sparkles className="w-7 h-7 text-white" />
                          </div>
                          <div>
                            <h2 className="text-3xl font-black tracking-tight">{DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!.name}</h2>
                            <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-bold">Premium Design System</p>
                          </div>
                        </div>

                        <div className="space-y-8">
                          {/* Variations Toggle */}
                          <div className="space-y-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 block">Variações</span>
                            <div className="grid grid-cols-2 gap-2">
                              <button 
                                onClick={() => setPreviewTheme('light')}
                                className={cn(
                                  "flex items-center justify-center gap-2 p-3 rounded-2xl border transition-all text-xs font-bold",
                                  previewTheme === 'light' ? "bg-white text-black border-white" : "bg-white/5 text-zinc-500 border-white/5 hover:bg-white/10"
                                )}
                              >
                                <Sun className="w-4 h-4" />
                                Claro
                              </button>
                              <button 
                                onClick={() => setPreviewTheme('dark')}
                                className={cn(
                                  "flex items-center justify-center gap-2 p-3 rounded-2xl border transition-all text-xs font-bold",
                                  previewTheme === 'dark' ? "bg-white text-black border-white" : "bg-white/5 text-zinc-500 border-white/5 hover:bg-white/10"
                                )}
                              >
                                <Moon className="w-4 h-4" />
                                Escuro
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <button 
                                onClick={() => setPreviewOrientation('portrait')}
                                className={cn(
                                  "flex items-center justify-center gap-2 p-3 rounded-2xl border transition-all text-xs font-bold",
                                  previewOrientation === 'portrait' ? "bg-white text-black border-white" : "bg-white/5 text-zinc-500 border-white/5 hover:bg-white/10"
                                )}
                              >
                                <Smartphone className="w-4 h-4" />
                                Vertical
                              </button>
                              <button 
                                onClick={() => setPreviewOrientation('landscape')}
                                className={cn(
                                  "flex items-center justify-center gap-2 p-3 rounded-2xl border transition-all text-xs font-bold",
                                  previewOrientation === 'landscape' ? "bg-white text-black border-white" : "bg-white/5 text-zinc-500 border-white/5 hover:bg-white/10"
                                )}
                              >
                                <Monitor className="w-4 h-4" />
                                Horizontal
                              </button>
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 block mb-4">Paleta de Cores</span>
                            <div className="grid grid-cols-2 gap-4">
                              {(() => {
                                const ds = DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!;
                                const currentDs = previewTheme === 'light' ? { ...ds, ...ds.lightMode } : { ...ds, ...ds.darkMode };
                                return [
                                  { label: 'Principal', color: currentDs.primaryColor },
                                  { label: 'Fundo', color: currentDs.backgroundColor },
                                  { label: 'Acento', color: currentDs.accentColor },
                                  { label: 'Texto', color: currentDs.textColor }
                                ].map((item) => (
                                  <button 
                                    key={item.label}
                                    onClick={() => copyToClipboard(item.color)}
                                    className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 hover:bg-white/10 transition-all group"
                                  >
                                    <div className="w-8 h-8 rounded-lg shadow-inner" style={{ backgroundColor: item.color }} />
                                    <div className="text-left">
                                      <p className="text-[9px] font-bold text-zinc-500 uppercase">{item.label}</p>
                                      <p className="text-xs font-mono group-hover:text-white transition-colors">{item.color}</p>
                                    </div>
                                  </button>
                                ));
                              })()}
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 block mb-4">Tipografia</span>
                            <div className="p-4 rounded-2xl bg-white/5 space-y-3">
                              <div className="flex justify-between items-center">
                                <p className="text-sm font-bold" style={{ fontFamily: DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!.fontFamily }}>
                                  {DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!.fontFamily.split(',')[0]}
                                </p>
                                <span className="text-[9px] px-2 py-1 rounded bg-white/10 text-zinc-400">Principal</span>
                              </div>
                              {DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!.secondaryFontFamily && (
                                <div className="flex justify-between items-center pt-3 border-t border-white/5">
                                  <p className="text-sm font-bold" style={{ fontFamily: DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!.secondaryFontFamily }}>
                                    {DESIGN_SYSTEMS.find(d => d.id === previewDesignSystemId)!.secondaryFontFamily!.split(',')[0]}
                                  </p>
                                  <span className="text-[9px] px-2 py-1 rounded bg-white/10 text-zinc-400">Secundária</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4 mt-12">
                        <button 
                          onClick={() => {
                            setTheme(previewTheme);
                            setOrientation(previewOrientation);
                            applyDesignSystem(previewDesignSystemId!, previewTheme, previewOrientation);
                          }}
                          className="w-full py-5 bg-white text-black font-black rounded-3xl hover:bg-zinc-200 transition-all shadow-2xl flex items-center justify-center gap-3"
                        >
                          <Layout className="w-5 h-5" />
                          <span>Aplicar ao Livro</span>
                        </button>
                        <button 
                          onClick={() => setPreviewDesignSystemId(null)}
                          className="w-full py-4 text-zinc-500 font-bold text-sm hover:text-white transition-colors"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </AnimatePresence>
      </main>
    </div>
  );
}
