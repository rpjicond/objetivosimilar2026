import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';

const milestones = [
  { year: '2019', label: 'Fundação' },
  { year: '2021', label: 'Crescimento' },
  { year: '2023', label: 'Inovação' },
  { year: '2025', label: 'Prestígio' },
  { year: '2026', label: 'Liderança' },
];

export default function TimelineHistory() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const x1 = useTransform(smoothProgress, [0, 1], [0, -200]);
  const x2 = useTransform(smoothProgress, [0, 1], [0, 200]);
  const opacity = useTransform(smoothProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0]);

  return (
    <section id="timeline-history" ref={containerRef} className="py-16 md:py-32 bg-white border-t border-zinc-100 overflow-hidden relative">
      {/* Background Decorative Years - desktop parallax refinement */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none opacity-[0.03]">
        <motion.div style={{ x: x1 }} className="text-[12vw] font-black whitespace-nowrap leading-none absolute -top-10 left-0 text-brand-dark">
          2019 2020 2021 2022 2023 2024 2025 2026
        </motion.div>
        <motion.div style={{ x: x2 }} className="text-[12vw] font-black whitespace-nowrap leading-none absolute -bottom-10 right-0 text-brand-primary">
          OBJETIVO SIMILAR OBJETIVO SIMILAR 
        </motion.div>
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-left mb-12 md:mb-20">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex flex-col gap-3 mb-10"
          >
            <span className="text-brand-dark font-display text-[24px] md:text-5xl uppercase tracking-tighter font-black leading-none">
              Nossa Trajetória
            </span>
            <span className="text-brand-primary font-display text-[36px] md:text-7xl uppercase tracking-tighter font-black leading-none">
              Objetivo Similar
            </span>
          </motion.div>
          
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-5xl md:text-8xl font-black text-brand-dark uppercase tracking-tighter leading-[0.85]"
          >
            Evolução <br className="md:hidden" />
            <span className="text-brand-primary">Constante</span>
          </motion.h2>
        </div>

        <div className="relative pt-6 md:pt-20 pb-16">
          {/* Main Timeline Track */}
          <div className="absolute left-8 md:left-0 md:top-1/2 w-[2px] md:w-full h-full md:h-[2px] bg-zinc-100 md:-translate-y-1/2" />
          
          {/* Animated Progress Line */}
          <motion.div 
            style={{ 
              height: typeof window !== 'undefined' && window.innerWidth < 768 ? useTransform(smoothProgress, [0.1, 0.9], ["0%", "100%"]) : "2.5px",
              width: typeof window !== 'undefined' && window.innerWidth >= 768 ? useTransform(smoothProgress, [0.2, 0.8], ["0%", "100%"]) : "2.5px",
            }}
            className="absolute left-[31px] md:left-0 md:top-1/2 bg-brand-primary md:-translate-y-1/2 z-10 shadow-[0_0_30px_#00aeef]"
          />

          <div className="grid grid-cols-1 md:grid-cols-5 gap-20 md:gap-8 relative z-20">
            {milestones.map((item, idx) => (
              <TimelineItem key={idx} item={item} index={idx} progress={smoothProgress} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function TimelineItem(props: any) {
  const { item, index, progress } = props;

  // Calculate threshold based on index (0.1 to 0.9 range)
  const threshold = 0.2 + (index * 0.15);
  
  const yearColor = useTransform(
    progress,
    [threshold - 0.05, threshold],
    ["#1d2d4d", "#00aeef"] // from brand-dark to brand-primary
  );

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.8, y: 50 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ 
        duration: 0.8, 
        delay: index * 0.1,
        ease: [0.16, 1, 0.3, 1]
      }}
      className="flex md:flex-col items-start md:items-center text-left md:text-center pl-20 md:pl-0 relative group"
    >
      {/* Dynamic Node removed as requested */}
      <div className="absolute left-7 md:left-1/2 md:top-1/2 w-4 h-4 md:-translate-x-1/2 md:-translate-y-1/2 z-30 pointer-events-none" />

      <div className={`flex flex-col ${index % 2 === 0 ? 'md:mt-40' : 'md:mb-40 md:order-first'} relative z-10`}>
        {/* Connecting Line for desktop */}
        <div className={`hidden md:block absolute left-1/2 -translate-x-1/2 w-0.5 bg-gradient-to-b from-brand-primary/0 via-brand-primary/20 to-brand-primary/0 ${index % 2 === 0 ? '-top-20 h-20' : '-bottom-20 h-20'}`} />
        
        <motion.span 
          style={{ color: yearColor }}
          whileHover={{ scale: 1.1, rotate: -2 }}
          className="font-display font-black text-4xl md:text-7xl mb-2 leading-none cursor-default transition-all duration-300"
        >
          {item.year}
        </motion.span>
        <span className="text-brand-primary font-black text-[10px] md:text-[12px] uppercase tracking-[0.4em] mb-4 block">
          {item.label}
        </span>
      </div>
    </motion.div>
  );
}

