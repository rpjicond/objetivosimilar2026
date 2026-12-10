/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, useScroll, useTransform, AnimatePresence } from "motion/react";
import {
  HardHat,
  Construction,
  Building2,
  Hammer,
  ArrowRight,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Instagram,
  Facebook,
  Linkedin,
  Music2,
  Menu,
  X,
  MessageCircle,
  Send,
  LinkedinIcon,
  MessageSquare,
  Bot,
  ChevronLeft,
  ChevronRight,
  Zap,
  Settings,
  Box,
  ShieldCheck,
  Ruler,
  Search
} from "lucide-react";
import TimelineHistory from './components/TimelineHistory';
import { Counter } from './components/Counter';
import RealEstatePage from './pages/RealEstatePage';
import AdminPage, { Project } from './pages/AdminPage';
import ContactForm from './components/ContactForm';

import { useState, useRef, useEffect } from "react";
import { collection, getDocs, query, orderBy, doc, getDoc } from "firebase/firestore";
import { db } from "./lib/firebase";

const services = [
  {
    icon: <Building2 className="w-8 h-8" />,
    title: "Construção",
    description: "A Objetivo Similar Construções é conhecida pela excelência na construção civil. A nossa equipa altamente capacitada e experiente garante que cada obra seja executada com precisão e qualidade."
  },
  {
    icon: <Construction className="w-8 h-8" />,
    title: "Cofragem",
    description: "A nossa abordagem é eficiente na armação de ferro, garantindo a máxima resistência das estruturas."
  },
  {
    icon: <Hammer className="w-8 h-8" />,
    title: "Remodelações",
    description: "As nossas remodelações transformam espaços com mestria, oferecendo resultados impressionantes. A nossa equipa de profissionais experientes trabalha em estreita colaboração com os clientes, garantindo que as suas necessidades e visões sejam plenamente atendidas."
  }
];

const INITIAL_PROJECTS = [
  {
    title: "Caparide Lisboa, remodelação",
    location: "Lisboa",
    year: "2024",
    type: "Remodelação",
    client: "Privado",
    images: [
      "/portofolio/caparide_lisboa/01.jpeg",
      "/portofolio/caparide_lisboa/02.jpg",
      "/portofolio/caparide_lisboa/03.jpg",
      "/portofolio/caparide_lisboa/04.jpg",
      "/portofolio/caparide_lisboa/05.jpg",
      "/portofolio/caparide_lisboa/06.jpeg",
      "/portofolio/caparide_lisboa/07.jpeg",
      "/portofolio/caparide_lisboa/08.jpeg"
    ],
    description: "Desafio de engenharia de precisão: escadas suspensas integradas com rigor milimétrico numa parede de betão. Uma estrutura elegante que desafia a gravidade com máxima solidez, aliando inovação, qualidade e bom gosto."
  }
];

const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/objetivosimilarconstrucoes/",
  facebook: "https://www.facebook.com/ObjetivoSimilarConstrucoes",
  tiktok: "https://www.tiktok.com/@luciopele",
  whatsapp: "https://wa.me/351911163406",
  email: "geral@objetivosimilar.pt"
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'real-estate' | 'admin'>('home');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [homeVideoUrl, setHomeVideoUrl] = useState("/portofolio/video_pub2.mp4");

  useEffect(() => {
    const fetchHomeVideo = async () => {
      try {
        const docSnap = await getDoc(doc(db, "configs", "main_video"));
        if (docSnap.exists() && docSnap.data().url) {
          setHomeVideoUrl(docSnap.data().url);
        }
      } catch (err) {
        console.error("Erro a carregar vídeo da home:", err);
      }
    };
    fetchHomeVideo();
  }, []);
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS as any);
  const [isSocialOpen, setIsSocialOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [activeProjectFilter, setActiveProjectFilter] = useState('TODOS');
  const [projectSearchQuery, setProjectSearchQuery] = useState('');

  // Inside the main render or as a memoized value
  const filteredProjects = projects.filter(p => {
    const matchesFilter = activeProjectFilter === 'TODOS' || p.type === activeProjectFilter;
    const searchLower = projectSearchQuery.toLowerCase();
    const matchesSearch = 
      p.title.toLowerCase().includes(searchLower) || 
      (p.location?.toLowerCase().includes(searchLower)) ||
      (p.type?.toLowerCase().includes(searchLower));
    return matchesFilter && matchesSearch;
  });
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [viewingVideo, setViewingVideo] = useState(false);

  useEffect(() => {
    setViewingVideo(false);
    setCurrentSlideIndex(0);
  }, [selectedProject]);

  const nextSlide = () => {
    if (selectedProject?.images) {
      setCurrentSlideIndex((prev) => (prev + 1) % selectedProject.images.length);
    }
  };

  const prevSlide = () => {
    if (selectedProject?.images) {
      setCurrentSlideIndex((prev) => (prev - 1 + selectedProject.images.length) % selectedProject.images.length);
    }
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const q = query(collection(db, "projects"));
        const querySnapshot = await getDocs(q);
        const fetchedProjects = querySnapshot.docs.map(doc => {
          const data = doc.data();
          const title = data.title || "";
          let images = data.images || [];
          if (title.toLowerCase().includes("caparide")) {
            images = [
              "/portofolio/caparide_lisboa/01.jpeg",
              "/portofolio/caparide_lisboa/02.jpg",
              "/portofolio/caparide_lisboa/03.jpg",
              "/portofolio/caparide_lisboa/04.jpg",
              "/portofolio/caparide_lisboa/05.jpg",
              "/portofolio/caparide_lisboa/06.jpeg",
              "/portofolio/caparide_lisboa/07.jpeg",
              "/portofolio/caparide_lisboa/08.jpeg"
            ];
          }
          return { id: doc.id, ...data, images } as Project;
        });
        
        // Merge initial projects with fetched ones, avoiding duplicates by title
        setProjects(prev => {
          const merged = [...fetchedProjects];
          INITIAL_PROJECTS.forEach(initProj => {
            if (!merged.some(p => p.title === initProj.title)) {
              merged.push(initProj as any);
            }
          });
          return merged;
        });
      } catch (error) {
        console.error("Error fetching projects:", error);
      }
    };
    fetchProjects();
  }, []);

  const [chatMessages, setChatMessages] = useState([
    { role: 'bot', text: 'Olá! Sou o assistente virtual da Objetivo Similar. Em que posso ajudar com o seu projeto de engenharia ou construção hoje?' }
  ]);
  const heroRef = useRef(null);

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    setChatMessages(prev => [...prev, { role: 'user', text: chatInput }]);
    setChatInput('');
    setTimeout(() => {
      setChatMessages(prev => [...prev, { role: 'bot', text: 'A nossa equipa comercial entrará em contacto muito brevemente. Poderia deixar o seu número de telemóvel ou email?' }]);
    }, 1000);
  };

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });

  const y = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  }, [isMenuOpen]);

  return (
    <div className="flex flex-col min-h-screen selection:bg-brand-primary selection:text-white bg-white overflow-x-hidden">
      {/* Fixed Navbar */}
      <AnimatePresence>
        {(currentPage === 'home' || currentPage === 'real-estate') && (
          <nav
            id="nav-header"
            className={`fixed top-0 w-full z-50 transition-all duration-500 ease-in-out ${isScrolled || currentPage === 'real-estate' ? 'bg-white/95 backdrop-blur-md shadow-xl py-2' : 'bg-white/70 backdrop-blur-md py-4 shadow-sm'}`}
          >
            <div className="max-w-[1600px] mx-auto px-4 md:px-6 w-full flex items-center justify-between gap-2">
              {/* Logo Area */}
              <div
                className="flex items-center gap-2 md:gap-3 group cursor-pointer min-w-0"
                onClick={() => {
                  setCurrentPage('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <div className="flex flex-col min-w-0 overflow-hidden uppercase">
                  <span className="font-display font-black text-[18px] xs:text-[20px] md:text-3xl tracking-tighter text-brand-dark leading-none truncate">
                    Objetivo Similar
                  </span>
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-[7px] xs:text-[8px] md:text-[10px] font-sans tracking-[0.05em] text-brand-primary font-bold mt-1 leading-none truncate">Construções Unipessoal LDA</span>
                    <span className="text-[6px] md:text-[8px] font-mono tracking-[0.02em] text-zinc-400 mt-0.5 leading-none truncate">Construção Civil e Engenharia</span>
                  </div>
                </div>
              </div>

              {/* Desktop Nav Links */}
              <div className="hidden lg:flex items-center gap-6 xl:gap-8 ml-auto">
                <div className="flex items-center gap-2 xl:gap-4">
                  {['INÍCIO', 'SERVIÇOS', 'PROJETOS', 'SOBRE NÓS', 'CONTACTO'].map((item) => (
                    <button
                      key={item}
                      onClick={() => {
                        const targetId = item === 'PROJETOS' ? 'nossos-projectos' : item.toLowerCase().replace(' ', '-');
                        if (currentPage !== 'home') {
                          setCurrentPage('home');
                          setTimeout(() => {
                            const el = document.getElementById(targetId);
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                          }, 1000);
                        } else {
                          const el = document.getElementById(targetId);
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className={`text-[10px] xl:text-[11px] font-black uppercase tracking-[0.15em] transition-all px-2 py-4 border-b-2 border-transparent hover:border-brand-primary ${item === 'INÍCIO' && currentPage === 'home' ? 'text-brand-primary border-brand-primary' : 'text-brand-dark hover:text-brand-primary'}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div className="h-4 w-px bg-zinc-200 mx-2" />

                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setCurrentPage('real-estate')}
                    className={`text-[10px] xl:text-[11px] font-black uppercase tracking-[0.15em] transition-all px-2 py-4 border-b-2 border-transparent ${currentPage === 'real-estate' ? 'text-brand-primary border-brand-primary' : 'text-brand-dark hover:text-brand-primary'}`}
                  >
                    IMÓVEIS
                  </button>

                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setIsContactModalOpen(true);
                    }}
                    className="relative overflow-hidden group text-[10px] xl:text-[11px] font-black uppercase tracking-[0.15em] bg-brand-dark text-white px-8 xl:px-10 py-3 rounded-sm hover:bg-brand-dark/95 transition-all shadow-lg block"
                  >
                    <span className="relative z-10">ORÇAMENTO</span>
                    <div className="absolute -inset-1 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out" />
                  </button>

                  <button
                    onClick={() => setCurrentPage('admin')}
                    className="group flex items-center justify-center p-2 text-brand-dark/20 hover:text-brand-primary transition-all ml-1"
                    title="Administrador"
                  >
                    <Box className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Mobile Bar Controls */}
              <div className="lg:hidden flex items-center gap-1.5 sm:gap-4 shrink-0">
                <button
                  onClick={() => setCurrentPage('real-estate')}
                  className={`text-[8px] xs:text-[9px] font-black uppercase tracking-[0.1em] px-2 sm:px-3 py-2 rounded-sm border whitespace-nowrap transition-all ${currentPage === 'real-estate' ? 'bg-brand-primary border-brand-primary text-brand-dark font-black' : 'border-zinc-200 text-brand-dark font-bold'}`}
                >
                  Imóveis
                </button>
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="p-2 text-brand-dark bg-zinc-50 rounded-sm hover:bg-zinc-100 transition-colors"
                  aria-label="Menu"
                >
                  {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Mobile Sidebar Overlay */}
            <AnimatePresence>
              {isMenuOpen && (
                <>
                  {/* Backdrop */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsMenuOpen(false)}
                    className="fixed inset-0 bg-brand-dark/40 backdrop-blur-sm z-[55] lg:hidden"
                  />

                  {/* Sidebar Menu */}
                  <motion.div
                    initial={{ x: '100%', opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: '100%', opacity: 0 }}
                    transition={{ type: "spring", damping: 30, stiffness: 300, bounce: 0 }}
                    className="lg:hidden fixed right-0 top-0 w-[85%] max-sm:w-sm h-screen bg-white z-[60] shadow-2xl flex flex-col pt-safe"
                  >
                    <div className="flex items-center justify-between px-8 py-10 border-b border-zinc-100">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <span className="font-display font-black text-lg md:text-xl tracking-tight text-brand-dark uppercase leading-none">Objetivo Similar</span>
                          <span className="text-[10px] font-sans text-brand-primary font-extrabold uppercase tracking-[0.1em] mt-1.5 leading-none">Construções Unipessoal LDA</span>
                          <span className="text-[8px] font-mono text-zinc-400 uppercase tracking-[0.05em] mt-0.5 leading-none">Construção Civil e Engenharia</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setIsMenuOpen(false)}
                        className="p-3 bg-zinc-50 text-brand-dark rounded-sm hover:bg-zinc-100 transition-colors"
                        aria-label="Fechar"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>

                    <div className="flex flex-col gap-1 p-8 overflow-y-auto">
                      {['Início', 'Serviços', 'Nossos Projectos', 'Sobre Nós', 'Contacto', 'Imóveis'].map((item) => (
                        <button
                          key={item}
                          onClick={() => {
                            if (item === 'Imóveis') setCurrentPage('real-estate');
                            else {
                              setCurrentPage('home');
                              setTimeout(() => {
                                const id = item.toLowerCase().replace(' ', '-');
                                const el = document.getElementById(id);
                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                              }, 100);
                            }
                            setIsMenuOpen(false);
                          }}
                          className={`text-left py-4 text-base font-black uppercase tracking-widest border-b border-transparent group flex items-center justify-between ${item === 'Imóveis' && currentPage === 'real-estate' ? 'text-brand-primary' : (item === 'Início' && currentPage === 'home' ? 'text-brand-primary' : 'text-brand-dark hover:text-brand-primary')}`}
                        >
                          <span>{item}</span>
                          {(item === 'Imóveis' && currentPage === 'real-estate') || (item === 'Início' && currentPage === 'home') ? (
                            <ArrowRight className="w-4 h-4 opacity-100" />
                          ) : (
                            <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                          )}
                        </button>
                      ))}

                      <button
                        onClick={() => {
                          setCurrentPage('admin');
                          setIsMenuOpen(false);
                        }}
                        className="text-left py-6 text-[9px] font-black uppercase tracking-[0.3em] text-zinc-300 mt-8 flex items-center gap-3 border-t border-zinc-100 pt-8"
                      >
                        <Box className="w-4 h-4" />
                        Acesso Administrativo
                      </button>
                    </div>

                    <div className="mt-auto p-10 bg-zinc-50 border-t border-zinc-100">
                      <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest leading-relaxed font-bold">
                        Fale connosco
                      </p>
                      <div className="mt-4 space-y-3">
                        <a href="tel:+351911163406" className="flex items-center gap-3 text-[11px] font-black text-brand-dark uppercase tracking-widest">
                          <Phone className="w-3.5 h-3.5 text-brand-primary" />
                          +351 911 163 406
                        </a>
                        <a href={`mailto:${SOCIAL_LINKS.email}`} className="flex items-center gap-3 text-[11px] font-black text-brand-dark uppercase tracking-widest">
                          <Mail className="w-3.5 h-3.5 text-brand-primary" />
                          {SOCIAL_LINKS.email}
                        </a>
                      </div>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </nav>
        )}
      </AnimatePresence>

      {/* Sticky layout wrapper */}
      <main className="flex-grow">
        {currentPage === 'home' ? (
          <>
            {/* Hero Section */}
            <section id="início" ref={heroRef} className="relative min-h-[100svh] flex items-end justify-center overflow-x-clip bg-white pb-24 md:pb-32 lg:pb-40">
              <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-bottom from-brand-dark/5 to-transparent pointer-events-none z-10" />

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 2, ease: "easeOut" }}
                className="absolute inset-0 pointer-events-none select-none z-[0] overflow-hidden"
              >
                <img
                  src="/casa_toptop.jpeg"
                  alt="Objetivo Similar Obra"
                  className="w-full h-full absolute inset-0 object-cover object-[70%_center] sm:object-right md:object-[center_top] opacity-90 md:opacity-100"
                  referrerPolicy="no-referrer"
                />
              </motion.div>

              <div className="max-w-7xl mx-auto px-6 w-full flex flex-col items-center lg:items-start z-10">
                <motion.div
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 1, delay: 0.5 }}
                  className="mb-8 max-w-xl bg-brand-primary/40 backdrop-blur-[2px] p-6 md:p-8 border-l-[10px] border-brand-primary shadow-2xl"
                >
                  <h1 className="font-display text-xl md:text-3xl lg:text-4xl font-black text-white uppercase tracking-tighter leading-[1.1]">
                    Transformamos <br />
                    A Sua Visão <br />
                    <span className="text-white">Em Realidade</span>
                  </h1>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 1 }}
                  className="w-full"
                >
                  <div className="flex flex-col sm:flex-row gap-4 items-center justify-center lg:justify-start">
                    <motion.button
                      onClick={() => setIsContactModalOpen(true)}
                      whileHover={{ scale: 0.96 }}
                      whileTap={{ scale: 0.94 }}
                      transition={{ type: "spring", stiffness: 400, damping: 17 }}
                      className="relative overflow-hidden w-full sm:w-auto bg-brand-dark text-white px-10 py-5 rounded-sm font-black shadow-[0_20px_40px_rgba(29,45,77,0.3)] hover:bg-brand-dark/95 transition-all flex items-center justify-center gap-4 group text-[11px] uppercase tracking-[0.25em]"
                    >
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
                      <span className="relative z-10">PEDIR ORÇAMENTO</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform relative z-10" />
                    </motion.button>
                    <button
                      onClick={() => setCurrentPage('real-estate')}
                      className="w-full sm:w-auto bg-white text-brand-dark border-2 border-brand-dark px-10 py-5 rounded-sm font-black hover:bg-zinc-50 transition-all text-[11px] uppercase tracking-[0.25em]"
                    >
                      IMÓVEIS
                    </button>
                  </div>
                </motion.div>
              </div>
            </section>

            {/* Trust Bar */}
            <div className="bg-brand-dark py-10 overflow-hidden whitespace-nowrap border-y-4 border-brand-primary">
              <motion.div
                animate={{ x: [0, -1000] }}
                transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                className="flex gap-24 items-center"
              >
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-12">
                    <span className="text-white font-display font-black text-3xl tracking-tight uppercase italic">Objetivo Similar</span>
                    <div className="w-4 h-4 bg-brand-primary rotate-45" />
                    <span className="text-white font-mono font-bold text-xs uppercase tracking-[0.5em]">Engenharia de Precisão</span>
                    <div className="w-4 h-4 border-2 border-brand-primary" />
                    <span className="text-white font-display font-black text-3xl tracking-tight uppercase">Construção Civil</span>
                    <div className="w-4 h-4 bg-brand-primary rounded-full" />
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Bento Services Section */}
            <section id="serviços" className="pt-32 pb-16 bg-white relative overflow-hidden border-y border-zinc-100">
              <div className="absolute inset-0 bg-grid-slate opacity-[0.03] pointer-events-none" />

              <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="mb-24">
                  <h2 className="font-display text-3xl md:text-8xl font-black text-brand-dark uppercase tracking-tight leading-tight">
                    A Nossa Especialidade <br />É a Precisão
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  {/* Bento 1: Construção */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="md:col-span-8 bg-brand-dark rounded-sm p-8 md:p-16 relative overflow-hidden group border border-white/5"
                  >
                    <div className="absolute inset-0 z-0">
                      <img
                        src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80"
                        alt="Modern Office Building Engineering"
                        className="w-full h-full object-cover opacity-25 group-hover:opacity-40 transition-all duration-700 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-br from-brand-dark/90 via-brand-dark/60 to-transparent" />
                    </div>
                    <div className="absolute top-0 right-0 w-96 h-96 bg-brand-primary opacity-5 group-hover:opacity-20 transition-opacity blur-[100px] -mr-48 -mt-48" />
                    <div className="relative z-10">
                      <div className="w-16 h-16 md:w-20 md:h-20 bg-brand-accent/20 rounded-sm flex items-center justify-center mb-10 border border-brand-accent/30">
                        <Building2 className="text-brand-accent w-8 h-8 md:w-10 md:h-10" />
                      </div>
                      <h3 className="text-white font-display text-2xl md:text-5xl font-black uppercase mb-8 tracking-tight">Construção e Engenharia</h3>
                      <p className="text-white/60 text-base md:text-xl max-w-xl leading-relaxed mb-12">
                        Somos uma empresa especializada em construção e engenharia que atende toda a região de Lisboa desde 2019. Garantimos excelência técnica e precisão em cada projeto.
                      </p>
                      <div className="flex flex-wrap gap-3">
                        {['EQUIPA CAPACITADA', 'PRECISÃO TÉCNICA', 'QUALIDADE PREMIUM'].map(tag => (
                          <div key={tag} className="px-4 py-1.5 border border-white/10 rounded-sm text-[8px] font-mono text-white/40 uppercase tracking-[0.2em] font-bold">
                            {tag}
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>

                  {/* Bento 2: Remodelações */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    className="md:col-span-4 bg-white border border-zinc-200 rounded-sm p-8 md:p-12 group flex flex-col justify-between relative overflow-hidden"
                  >
                    <div className="absolute inset-0 z-0">
                      <img
                        src="https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80"
                        alt="Elegant Interior Renovation"
                        className="w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-all duration-700 group-hover:scale-110"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-white/80 via-white/40 to-transparent" />
                    </div>

                    <div className="mb-10 lg:mb-0 relative z-10">
                      <div className="w-14 h-14 bg-brand-dark rounded-sm flex items-center justify-center mb-10 shadow-xl group-hover:bg-brand-primary transition-colors">
                        <Hammer className="text-white w-7 h-7" />
                      </div>
                      <h3 className="font-display text-2xl font-black text-brand-dark uppercase mb-6 leading-tight tracking-tight">Remodelações</h3>
                      <p className="text-brand-muted text-sm md:text-base leading-relaxed mb-10">
                        Transformamos espaços com mestria, trabalhando em colaboração para ir ao encontro das visões dos nossos clientes.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const el = document.getElementById('nossos-projectos');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="flex items-center gap-3 text-brand-primary font-black text-[11px] uppercase tracking-[0.2em] group-hover:gap-6 transition-all relative z-10"
                    >
                      Ver Nossos Projectos <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.div>

                  {/* Bento 3: Ferro e Cofragem */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    className="md:col-span-12 bg-white border-y-4 border-brand-dark rounded-sm p-8 lg:p-20 group relative overflow-hidden"
                  >
                    <div className="absolute inset-0 z-0">
                      <img
                        src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80"
                        alt="Construction Rebar and Formwork Specialists"
                        className="w-full h-full object-cover opacity-35 group-hover:opacity-55 transition-all duration-700 group-hover:scale-110"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-white via-white/50 to-transparent" />
                      <div className="absolute inset-0 bg-white/5" />
                    </div>

                    <div className="max-w-3xl relative z-10">
                      <div className="w-14 h-14 bg-brand-dark rounded-sm flex items-center justify-center mb-10 shadow-xl group-hover:bg-brand-primary transition-colors">
                        <Construction className="text-white w-7 h-7" />
                      </div>
                      <h3 className="font-display text-2xl md:text-5xl font-black text-brand-dark uppercase mb-8 leading-tight tracking-tight">Cofragem</h3>
                      <p className="text-brand-muted text-base md:text-xl leading-relaxed mb-10">
                        A nossa abordagem é eficiente na armação de ferro, garantindo a máxima resistência das estruturas.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-4">
                        <button onClick={() => setIsContactModalOpen(true)} className="w-full sm:w-auto text-center bg-brand-dark text-white px-6 py-3 md:px-8 md:py-4 rounded-sm font-black text-[9px] md:text-[10px] uppercase tracking-widest shadow-xl hover:bg-brand-primary transition-colors">Consultar Especialista</button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </section>

            {/* Somente o melhor Section */}
            <section id="sobre-nós" className="pt-16 pb-32 bg-white overflow-hidden relative border-b border-zinc-100">
              <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-24 items-center relative z-10">
                <div className="relative group perspective-1000 order-2 md:order-1">
                  <div className="absolute -inset-4 border-2 border-brand-primary/20 scale-95 group-hover:scale-100 transition-transform duration-500 rounded-sm" />
                  <motion.div
                    whileHover={{ rotateY: -10, rotateX: 5, scale: 1.02 }}
                    className="relative transform-gpu shadow-3xl"
                  >
                    <img
                      src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1200&q=80"
                      alt="Construction in progress"
                      className="rounded-sm shadow-[30px_30px_0px_rgba(29,45,77,0.1)] transition-all duration-700 w-full border-2 border-brand-dark"
                      referrerPolicy="no-referrer"
                    />
                  </motion.div>
                  <div className="absolute -bottom-10 -right-10 w-24 h-24 bg-brand-accent border-4 border-brand-dark flex items-center justify-center text-brand-dark shadow-2xl group-hover:-translate-y-2 transition-transform">
                    <HardHat className="w-10 h-10" />
                  </div>
                </div>
                <div className="order-1 md:order-2">
                  <div className="w-16 h-1 bg-brand-primary mb-6" />
                  <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-brand-dark uppercase overflow-hidden leading-tight tracking-tight mb-6">
                    Uma equipe especializada na construção do seu <span className="bg-brand-dark text-white px-4 inline-block whitespace-nowrap">imóvel</span>
                  </h2>
                  <p className="text-brand-muted text-lg mb-8 leading-relaxed font-medium font-sans border-l-8 border-brand-primary/20 pl-8 max-w-lg">
                    A Objetivo Similar é uma marca de referência em construction e engenharia, servindo toda a cidade de Lisboa desde 2019 com rigor, transparência e elevado padrão de qualidade.
                  </p>
                  <motion.button
                    onClick={() => setIsContactModalOpen(true)}
                    whileHover={{ scale: 0.98 }}
                    className="bg-brand-dark text-white px-12 py-6 rounded-sm font-black shadow-2xl hover:bg-brand-primary transition-all uppercase tracking-[0.3em] text-[11px] flex items-center justify-center md:justify-start gap-6 group"
                  >
                    Solicitar Orçamento <ArrowRight className="w-4 h-4 text-brand-primary group-hover:translate-x-2 transition-transform" />
                  </motion.button>
                </div>
              </div>
            </section>

            {/* Blueprints and Architecture Section */}
            <section className="py-32 bg-brand-bg relative overflow-hidden border-t-2 border-zinc-100">
              <div className="absolute inset-0 z-0 opacity-20 pointer-events-none contrast-110">
                <img
                  src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1920&q=80"
                  className="w-full h-full object-cover mix-blend-multiply"
                  alt=""
                />
              </div>
              <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="grid lg:grid-cols-2 gap-24 items-center">
                  <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    className="relative order-2 lg:order-1 perspective-1000"
                  >
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                      whileHover={{ rotateY: -15, rotateX: 10, scale: 1.05, z: 20 }}
                      style={{ transformStyle: 'preserve-3d' }}
                      className="relative z-10 rounded-sm overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.1)] transform-gpu"
                    >
                      <img
                        src="https://images.unsplash.com/photo-1531834685032-c34bf0d84c77?auto=format&fit=crop&w=1200&q=80"
                        alt="Architectural Plan"
                        className="w-full h-auto object-cover rounded-sm shadow-inner"
                        referrerPolicy="no-referrer"
                      />
                    </motion.div>
                  </motion.div>

                  <div className="order-1 lg:order-2">
                    <span className="text-brand-primary font-mono text-[10px] uppercase tracking-[0.5em] mb-6 block font-black underline underline-offset-8">Desenho e Planeamento</span>
                    <h2 className="font-display text-5xl md:text-7xl font-black text-brand-dark uppercase overflow-hidden leading-tight tracking-tight mb-10">
                      Arquitetura de Impacto <br />e Engenharia de Ética
                    </h2>
                    <div className="space-y-8 mb-12">
                      {[
                        { title: "Detalhamento Millimétrico", desc: "Planos que eliminam a dúvida na execução física." },
                        { title: "Sustentabilidade Técnica", desc: "Estruturas leves que respeitam o orçamento e o planeta." },
                        { title: "Ética de Materiais", desc: "Garantia de que o especificado é o que será aplicado." }
                      ].map((item, i) => (
                        <div key={i} className="flex gap-6 group">
                          <div className="w-12 h-12 bg-white border-2 border-zinc-100 rounded-sm flex items-center justify-center shrink-0 group-hover:border-brand-primary transition-colors">
                            <span className="font-mono text-brand-primary font-bold">{i + 1}</span>
                          </div>
                          <div>
                            <h4 className="font-display font-black text-brand-dark uppercase text-xl leading-none mb-2 tracking-tight">{item.title}</h4>
                            <p className="text-brand-muted text-sm leading-relaxed">{item.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Nossos Projectos Showcase - TRANSFORMADO EM GRELHA COMPLETA */}
            <section id="nossos-projectos" className="py-20 md:py-32 bg-white relative overflow-hidden border-t border-zinc-100">
              <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="flex flex-col mb-16 md:mb-24 gap-12">
                  <div className="max-w-4xl">
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      className="space-y-2"
                    >
                      <h2 className="font-display text-5xl md:text-9xl font-black text-brand-dark uppercase tracking-tighter leading-[0.8]">
                        Projetos
                      </h2>
                      <h2 className="font-display text-5xl md:text-9xl font-black text-brand-primary uppercase tracking-tighter leading-[0.8]">
                        Que Elevam
                      </h2>
                      <h2 className="font-display text-5xl md:text-9xl font-black text-brand-dark uppercase tracking-tighter leading-[0.8]">
                        O Seu Padrão
                      </h2>
                    </motion.div>
                  </div>

                  {/* Project Filters and Search Box */}
                  <div className="flex flex-col gap-10 w-full mt-10 pb-8 border-b border-zinc-100">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                      <div className="flex flex-wrap gap-x-6 md:gap-x-10 gap-y-4">
                        <button
                          onClick={() => setActiveProjectFilter('TODOS')}
                          className={`text-[11px] md:text-xs font-black uppercase tracking-[0.2em] transition-all relative py-2 shrink-0 ${activeProjectFilter === 'TODOS' ? 'text-brand-primary' : 'text-zinc-400 hover:text-brand-dark'}`}
                        >
                          Todos
                          {activeProjectFilter === 'TODOS' && (
                            <motion.div layoutId="activeFilter" className="absolute bottom-0 left-0 right-0 h-1 bg-brand-primary" />
                          )}
                        </button>

                        {/* Filter by Unique Types from projects */}
                        {Array.from(new Set(projects.map(p => p.type))).filter(Boolean).sort().map((type) => (
                          <button
                            key={type}
                            onClick={() => setActiveProjectFilter(type)}
                            className={`text-[11px] md:text-xs font-black uppercase tracking-[0.2em] transition-all relative py-2 shrink-0 ${activeProjectFilter === type ? 'text-brand-primary' : 'text-zinc-400 hover:text-brand-dark'}`}
                          >
                            {type}
                            {activeProjectFilter === type && (
                              <motion.div layoutId="activeFilter" className="absolute bottom-0 left-0 right-0 h-1 bg-brand-primary" />
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Search Bar */}
                      <div className="relative w-full md:w-80 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 group-focus-within:text-brand-primary transition-colors" />
                        <input
                          type="text"
                          placeholder="PESQUISAR PROJECTO OU LOCALIZAÇÃO..."
                          value={projectSearchQuery}
                          onChange={(e) => setProjectSearchQuery(e.target.value)}
                          className="w-full bg-zinc-50 border-b-2 border-zinc-200 py-3 pl-12 pr-4 text-[10px] font-black uppercase tracking-widest focus:border-brand-primary focus:bg-white outline-none transition-all placeholder:text-zinc-300"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* GRELHA DE PROJECTOS */}
                <div className="mt-12">
                  {filteredProjects.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                      <AnimatePresence mode="popLayout">
                        {filteredProjects.map((project) => (
                          <motion.div
                            layout
                            key={project.id || project.title}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.4 }}
                            className="w-full aspect-[4/5] sm:aspect-square relative rounded-sm overflow-hidden group shadow-xl border border-zinc-100 cursor-pointer"
                            onClick={() => {
                              setSelectedProject(project);
                              setCurrentSlideIndex(0);
                            }}
                          >
                            <img
                              src={project.images[0]}
                              alt={project.title}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.src = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80";
                              }}
                            />
                            <div className="absolute inset-0 bg-brand-dark/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-8">
                              <h3 className="text-white font-display text-2xl font-black uppercase tracking-tight leading-none mb-2">
                                {project.title}
                              </h3>
                              {project.location && (
                                <div className="flex items-center gap-2 text-zinc-300 font-mono text-[8px] uppercase tracking-[0.2em] mb-4">
                                  <MapPin className="w-2.5 h-2.5 text-brand-primary" />
                                  {project.location}
                                </div>
                              )}
                              <div className="flex items-center gap-2 text-white font-black text-[9px] uppercase tracking-[0.2em]">
                                Ver Detalhes <ArrowRight className="w-3 h-3 text-brand-primary" />
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <motion.div 
                      initial={{ opacity: 0 }} 
                      animate={{ opacity: 1 }} 
                      className="py-32 flex flex-col items-center justify-center text-center px-12"
                    >
                      <Search className="w-12 h-12 text-zinc-200 mb-6" />
                      <h4 className="text-brand-dark font-black uppercase tracking-widest text-lg mb-2">Sem Resultados</h4>
                      <p className="text-zinc-400 font-mono text-[10px] uppercase tracking-widest max-w-xs">
                        Não encontramos nenhum projecto que corresponda à sua pesquisa ou filtro.
                      </p>
                      <button 
                        onClick={() => {
                          setProjectSearchQuery('');
                          setActiveProjectFilter('TODOS');
                        }}
                        className="mt-8 text-brand-primary font-black uppercase text-[10px] tracking-widest hover:underline"
                      >
                        Limpar Filtros
                      </button>
                    </motion.div>
                  )}
                </div>

                {/* DIV DE VÍDEO COM ANIMAÇÃO EM DESTAQUE (POR BAIXO DOS PROJECTOS) */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 30 }}
                  whileInView={{ opacity: 1, scale: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="w-full max-w-4xl mx-auto rounded-sm overflow-hidden mt-12 md:mt-20 relative group shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-zinc-100 bg-black flex items-center justify-center h-[400px] md:h-[600px]"
                >
                  <div className="absolute inset-0 bg-brand-dark/5 z-10 pointer-events-none group-hover:bg-brand-dark/0 transition-all duration-700" />
                  <video
                    src={homeVideoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="max-w-full max-h-full object-contain block"
                  />
                </motion.div>
              </div>
            </section>

            {/* Seção de História e Trajetória - AZUL ESCURO MANTIDO */}
            <div className="text-brand-dark">
              <TimelineHistory />
            </div>

            {/* Stats Bar Animada */}
            <section className="bg-white py-12 md:py-20 border-t border-zinc-100 relative overflow-hidden">
              <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-12 text-center z-10 relative">
                {[
                  { value: 2019, label: "Em Lisboa desde", suffix: "" },
                  { value: 138, label: "Projetos Concluídos", suffix: "" },
                  { value: 12, label: "Especialistas", suffix: "" },
                  { value: 100, label: "Segurança Técnica", suffix: "%" }
                ].map((stat, idx) => (
                  <div key={idx}>
                    <div className="text-brand-primary font-display text-5xl md:text-6xl font-black mb-2 italic">
                      <Counter to={stat.value} suffix={stat.suffix} />
                    </div>
                    <div className="text-brand-muted text-[10px] uppercase tracking-[3px] font-bold">{stat.label}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Contact Section */}
            <section id="contacto" className="py-24 bg-brand-bg relative overflow-hidden">
              <div className="absolute inset-0 bg-brand-dark/5 pointer-events-none" />
              <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="flex flex-col items-center mb-16 text-center">
                  <span className="text-brand-primary font-black text-[11px] uppercase tracking-[0.3em] mb-4">Estamos Prontos</span>
                  <h2 className="font-display text-4xl md:text-6xl font-black text-brand-dark uppercase tracking-tight">Entre em <span className="text-brand-primary">Contacto</span></h2>
                  <div className="w-24 h-1.5 bg-brand-primary mt-6 mb-8" />
                  <p className="text-brand-muted max-w-2xl text-lg font-medium">A nossa equipa comercial está disponível para esclarecer todas as suas dúvidas. Visite-nos ou entre em contacto pelos meios abaixo.</p>
                </div>

                <div className="grid lg:grid-cols-2 gap-12 lg:gap-24 items-stretch">
                  <div className="flex flex-col gap-6">
                    <div className="bg-white rounded-[30px] p-8 md:p-12 shadow-2xl flex-1 flex flex-col justify-center relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-bl-[100px] -mr-8 -mt-8 transition-transform group-hover:scale-110" />

                      <div className="space-y-10 relative z-10">
                        <div className="flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6 text-center md:text-left">
                          <div className="w-14 h-14 rounded-full bg-brand-bg flex items-center justify-center shrink-0 shadow-lg text-brand-primary">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                          </div>
                          <div className="w-full">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-primary mb-2">A Nossa Sede</h4>
                            <p className="text-brand-dark font-bold text-lg leading-tight w-full md:w-3/4 mx-auto md:mx-0">Rua da Lavandeira, nº11 loja 3<br />Azambuja, Portugal</p>
                          </div>
                        </div>

                        <div className="flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6 text-center md:text-left">
                          <div className="w-14 h-14 rounded-full bg-brand-bg flex items-center justify-center shrink-0 shadow-lg text-brand-primary">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                          </div>
                          <div className="w-full">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-primary mb-2">Ligue-nos</h4>
                            <a href="tel:911163406" className="text-brand-dark font-bold text-xl md:text-2xl hover:text-brand-primary transition-colors block mt-1">+351 911 163 406</a>
                          </div>
                        </div>

                        <div className="flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6 text-center md:text-left">
                          <div className="w-14 h-14 rounded-full bg-brand-bg flex items-center justify-center shrink-0 shadow-lg text-brand-primary">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                          </div>
                          <div className="w-full">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-primary mb-2">Envie um e-mail</h4>
                            <a href={`mailto:${SOCIAL_LINKS.email}`} className="text-brand-dark font-bold text-[15px] sm:text-lg hover:text-brand-primary transition-colors block mt-1 break-all">{SOCIAL_LINKS.email}</a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[30px] overflow-hidden border border-brand-primary/10 shadow-2xl h-[450px] lg:h-auto">
                    <iframe
                      src="https://maps.google.com/maps?q=Rua%20da%20Lavandeira%2011%20loja%203%20Azambuja%20Portugal&t=&z=15&ie=UTF8&iwloc=&output=embed"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    ></iframe>
                  </div>
                </div>
              </div>
            </section>
          </>
        ) : currentPage === 'admin' ? (
          <AdminPage onBackToSite={() => setCurrentPage('home')} />
        ) : (
          <RealEstatePage onBack={() => setCurrentPage('home')} />
        )}
      </main>

      {/* Modal Project Viewer */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-brand-dark/95 backdrop-blur-xl p-4 md:p-12"
            onClick={() => setSelectedProject(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-6xl aspect-video md:aspect-auto md:h-[85vh] bg-black rounded-lg overflow-hidden shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedProject(null)}
                className="absolute top-4 right-4 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-[210] shadow-xl"
              >
                <X className="w-6 h-6" />
              </button>

              {selectedProject.videoUrl && (
                <div className="absolute top-4 left-4 flex gap-2 z-[210]">
                  <button
                    onClick={() => setViewingVideo(false)}
                    className={`px-4 py-2 text-[9px] font-black uppercase tracking-wider rounded-sm transition-all shadow-md ${!viewingVideo ? 'bg-brand-primary text-brand-dark font-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
                  >
                    Galeria
                  </button>
                  <button
                    onClick={() => setViewingVideo(true)}
                    className={`px-4 py-2 text-[9px] font-black uppercase tracking-wider rounded-sm transition-all shadow-md ${viewingVideo ? 'bg-brand-primary text-brand-dark font-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
                  >
                    Vídeo do Projecto
                  </button>
                </div>
              )}

              <div className="flex-1 w-full relative group">
                {viewingVideo ? (
                  <div className="w-full h-full bg-zinc-950 flex items-center justify-center p-4">
                    <video
                      src={selectedProject.videoUrl}
                      controls
                      autoPlay
                      className="max-w-full max-h-full object-contain rounded-sm"
                    />
                  </div>
                ) : (
                  <>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentSlideIndex}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                        className="w-full h-full"
                      >
                        <img
                          src={selectedProject.images[currentSlideIndex]}
                          alt={selectedProject.title}
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </motion.div>
                    </AnimatePresence>

                    {selectedProject.images?.length > 1 && (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); prevSlide(); }}
                          className="absolute left-4 top-1/2 -translate-y-1/2 p-4 bg-white/10 hover:bg-brand-primary rounded-full text-white transition-all z-20 backdrop-blur-md border border-white/20"
                        >
                          <ChevronLeft className="w-8 h-8" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); nextSlide(); }}
                          className="absolute right-4 top-1/2 -translate-y-1/2 p-4 bg-white/10 hover:bg-brand-primary rounded-full text-white transition-all z-20 backdrop-blur-md border border-white/20"
                        >
                          <ChevronRight className="w-8 h-8" />
                        </button>

                        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                          {selectedProject.images.map((_: any, i: number) => (
                            <div
                              key={i}
                              className={`h-1.5 transition-all duration-300 rounded-full ${i === currentSlideIndex ? 'w-8 bg-brand-primary' : 'w-2 bg-white/30'}`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}

                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-6 md:p-12 pointer-events-none">
                    <div className="flex flex-wrap gap-4 mb-4">
                      {selectedProject.type && (
                        <span className="bg-brand-primary text-brand-dark font-mono text-[9px] uppercase tracking-[0.2em] font-black px-3 py-1 rounded-sm">
                          {selectedProject.type}
                        </span>
                      )}
                      {selectedProject.year && (
                        <span className="bg-white/10 backdrop-blur-md text-white font-mono text-[9px] uppercase tracking-[0.2em] font-black px-3 py-1 rounded-sm border border-white/10">
                          Ano: {selectedProject.year}
                        </span>
                      )}
                      {selectedProject.client && (
                        <span className="bg-white/10 backdrop-blur-md text-white font-mono text-[9px] uppercase tracking-[0.2em] font-black px-3 py-1 rounded-sm border border-white/10">
                          Cliente: {selectedProject.client}
                        </span>
                      )}
                    </div>
                    
                    <h3 className="text-white font-display text-2xl md:text-5xl font-black uppercase tracking-tight leading-tight">
                      {selectedProject.title}
                    </h3>

                    {selectedProject.location && (
                      <div className="flex items-center gap-2 text-zinc-300 font-mono text-[10px] uppercase tracking-[0.2em] mt-4">
                        <MapPin className="w-3 h-3 text-brand-primary" />
                        {selectedProject.location}
                      </div>
                    )}

                    {selectedProject.description && (
                      <p className="text-white/70 text-sm md:text-base leading-relaxed mt-6 max-w-3xl font-medium whitespace-pre-wrap text-left">
                        {selectedProject.description}
                      </p>
                    )}

                    <p className="text-white/40 font-mono text-[10px] uppercase tracking-widest mt-6">
                      Imagem {currentSlideIndex + 1} de {selectedProject.images.length}
                    </p>
                  </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Budget Modal */}
      <AnimatePresence>
        {isContactModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-dark/80 backdrop-blur-md p-4 md:p-8 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsContactModalOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-5xl bg-brand-dark rounded-[40px] p-6 md:p-12 overflow-hidden shadow-2xl border border-white/10 my-auto"
            >
              <button
                onClick={() => setIsContactModalOpen(false)}
                className="absolute top-4 right-4 md:top-8 md:right-8 p-3 bg-white/5 hover:bg-white/10 rounded-full text-white transition-colors z-20"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 z-0 pointer-events-none" />

              <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-start relative z-10 max-h-[85vh] overflow-y-auto no-scrollbar pb-6 pr-2">
                <div className="pt-8">
                  <span className="text-brand-primary font-extrabold text-xs uppercase tracking-[3px] mb-6 block">Vamos Começar?</span>
                  <h2 className="font-display text-3xl md:text-5xl font-extrabold text-white uppercase leading-tight tracking-tight mb-8">O próximo passo da sua <span className="text-brand-primary">construção</span></h2>

                  <div className="rounded-[24px] overflow-hidden border border-white/10 h-48 md:h-64 shadow-2xl hidden lg:block">
                    <iframe
                      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d199298.58334812318!2d-9.28187!3d38.7436!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xd19331a61d4f33b%3A0x400ebbde49036d0!2sLisbon%2C%20Portugal!5e0!3m2!1sen!2s!4v1713286000000!5m2!1sen!2s"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    ></iframe>
                  </div>
                </div>
                <div className="w-full">
                  <ContactForm />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      {currentPage === 'home' && (
        <footer className="bg-brand-dark text-white pt-24 pb-12 overflow-hidden relative mt-auto">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-primary to-transparent opacity-30" />

          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-16 mb-20">
            <div className="space-y-8 sm:col-span-2 lg:col-span-5">
              <div className="font-display font-black text-2xl lg:text-3xl xl:text-4xl tracking-tight uppercase text-brand-primary mb-4 break-words">
                Objetivo <span className="text-white">Similar</span>
              </div>
              <p className="text-brand-primary text-[11px] font-sans font-black uppercase tracking-[0.1em] mb-6 border-l-2 border-brand-primary pl-4">
                Construções Unipessoal LDA
              </p>
              <p className="text-white/40 text-sm leading-relaxed max-w-xs">
                Líderes em construção civil e engenharia em Portugal, transformando visões arquitetónicas em marcos sólidos de engenharia.
              </p>
              <div className="flex gap-4">
                {[
                  { Icon: Instagram, url: SOCIAL_LINKS.instagram },
                  { Icon: Facebook, url: SOCIAL_LINKS.facebook },
                  { Icon: Music2, url: SOCIAL_LINKS.tiktok }
                ].map((social, i) => (
                  <a
                    key={i}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 hover:text-brand-primary hover:border-brand-primary transition-all cursor-pointer group"
                  >
                    <social.Icon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  </a>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <h4 className="text-[10px] uppercase tracking-[3px] font-bold text-brand-primary mb-8 underline underline-offset-8 decoration-white/10">Links Rápidos</h4>
              <ul className="space-y-4">
                {['Início', 'Serviços', 'Nossos Projectos', 'Contactos'].map(item => (
                  <li key={item}>
                    <button
                      onClick={() => {
                        if (currentPage !== 'home') {
                          setCurrentPage('home');
                          setTimeout(() => {
                            const id = item === 'Contactos' ? 'contacto' : item.toLowerCase().replace(' ', '-');
                            const el = document.getElementById(id);
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                          }, 100);
                        } else {
                          const id = item === 'Contactos' ? 'contacto' : item.toLowerCase().replace(' ', '-');
                          const el = document.getElementById(id);
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className="text-sm text-white/60 hover:text-brand-primary transition-colors flex items-center gap-2 group"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-white/10 group-hover:bg-brand-primary transition-colors" />
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h4 className="text-[10px] uppercase tracking-[3px] font-bold text-brand-primary mb-8 underline underline-offset-8 decoration-white/10">Os Nossos Serviços</h4>
              <ul className="space-y-4">
                {['Construção', 'Cofragem', 'Remodelações'].map(item => (
                  <li key={item} className="text-sm text-white/60 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-white/10" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-8 lg:col-span-3">
              <h4 className="text-[10px] uppercase tracking-[3px] font-bold text-brand-primary mb-8 underline underline-offset-8 decoration-white/10">Newsletter</h4>
              <p className="text-sm text-white/40 leading-relaxed">
                Receba atualizações sobre os nossos novos projetos e inovações técnicas.
              </p>
              <div className="relative">
                <input
                  type="email"
                  placeholder="O seu e-mail"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-6 pr-14 text-sm focus:outline-none focus:border-brand-primary transition-all"
                />
                <button className="absolute right-2 top-2 w-10 h-10 bg-brand-primary text-brand-dark rounded-xl flex items-center justify-center hover:brightness-110 transition-all">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-6 pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="space-y-4 text-center md:text-left">
              <div className="text-[9px] text-white/20 uppercase tracking-[2px] font-bold">
                © 2026 Objetivo Similar - Construção Civil & Engenharia Unipessoal LDA. Todos os direitos reservados.
              </div>
              <div className="text-[8px] text-white/10 uppercase tracking-[1px] max-w-md">
                Website desenvolvido por <a href="https://rolpix-technologies.com/" target="_blank" rel="noopener noreferrer" className="text-brand-primary/50 hover:text-brand-primary transition-all font-black">Rolpix Technologies</a>.
                Rolpix é o nome comercial da NOLMA INVESTMENT OÜ (Reg. 17318858).
              </div>
            </div>
            <div className="flex gap-8 text-[9px] text-white/20 uppercase tracking-[2px] font-bold">
              <button onClick={() => setCurrentPage('admin')} className="hover:text-brand-primary opacity-50 hover:opacity-100 transition-opacity">Gestão</button>
              <a href="#" className="hover:text-brand-primary">Privacidade</a>
              <a href="#" className="hover:text-brand-primary">Termos</a>
            </div>
          </div>
        </footer>
      )}

      {/* Floating Action Button (Social Hub) */}
      {currentPage !== 'admin' && (
        <div className="fixed bottom-10 left-6 md:left-10 z-50 flex flex-col items-start gap-4">
          {isSocialOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="flex flex-col gap-4 mb-2 origin-bottom-left"
            >
              {[
                { icon: Instagram, color: "bg-[#E1306C]", label: "Instagram", url: SOCIAL_LINKS.instagram },
                { icon: Facebook, color: "bg-[#1877F2]", label: "Facebook", url: SOCIAL_LINKS.facebook },
                { icon: Music2, color: "bg-[#000000]", label: "TikTok", url: SOCIAL_LINKS.tiktok },
                { icon: MessageCircle, color: "bg-[#25D366]", label: "WhatsApp", url: SOCIAL_LINKS.whatsapp }
              ].map((social, i) => (
                <motion.a
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ scale: 1.1, x: 5 }}
                  className={`${social.color} text-white p-4 rounded-full shadow-2xl flex items-center gap-3 group relative overflow-hidden`}
                >
                  <social.icon className="w-5 h-5 relative z-10" />
                  <span className="text-xs font-bold uppercase tracking-widest overflow-hidden w-0 group-hover:w-20 transition-all duration-300 relative z-10 whitespace-nowrap text-left">
                    {social.label}
                  </span>
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform" />
                </motion.a>
              ))}
            </motion.div>
          )}

          <motion.button
            onClick={() => setIsSocialOpen(!isSocialOpen)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className={`w-16 h-16 rounded-full shadow-[0_10px_30px_rgba(29,45,77,0.3)] flex items-center justify-center transition-all duration-300 z-50 bg-brand-dark text-white ${isSocialOpen ? 'rotate-45' : ''}`}
          >
            {isSocialOpen ? <X className="w-8 h-8" /> : (
              <div className="relative">
                <MessageCircle className="w-8 h-8" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full animate-ping" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full" />
              </div>
            )}
          </motion.button>
        </div>
      )}
    </div>
  );
}
