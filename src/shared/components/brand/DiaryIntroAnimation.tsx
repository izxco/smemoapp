import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface DiaryIntroAnimationProps {
  onFinish: () => void;
}

interface FlipPageConfig {
  id: number;
  delay: number;
  tabColor: string;
  tabTop: string;
  headerWidth: string;
}

const FLIP_PAGES: FlipPageConfig[] = [
  { id: 0, delay: 0.72, tabColor: '#FEC502', tabTop: '14%', headerWidth: '58%' },
  { id: 1, delay: 0.88, tabColor: '#23B5D7', tabTop: '30%', headerWidth: '46%' },
  { id: 2, delay: 1.04, tabColor: '#E75792', tabTop: '46%', headerWidth: '64%' },
  { id: 3, delay: 1.20, tabColor: '#FEC502', tabTop: '62%', headerWidth: '52%' },
  { id: 4, delay: 1.36, tabColor: '#23B5D7', tabTop: '76%', headerWidth: '42%' },
];

const QUADRETTI_STYLE: React.CSSProperties = {
  backgroundColor: '#fcfcfc',
  backgroundImage:
    'linear-gradient(to right, rgba(8, 8, 8, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(8, 8, 8, 0.08) 1px, transparent 1px)',
  backgroundSize: '14px 14px',
};

export const DiaryIntroAnimation: React.FC<DiaryIntroAnimationProps> = ({ onFinish }) => {
  const [phase, setPhase] = useState<'open' | 'zoom'>('open');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onFinish();
      return;
    }

    const zoomTimer = window.setTimeout(() => setPhase('zoom'), 1750);
    const doneTimer = window.setTimeout(() => onFinish(), 2350);

    return () => {
      window.clearTimeout(zoomTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === 'zoom' ? 0 : 1 }}
      transition={{ duration: 0.55, delay: phase === 'zoom' ? 0.12 : 0, ease: [0.4, 0, 0.2, 1] }}
      onClick={onFinish}
      className="fixed inset-0 z-[200] flex cursor-pointer items-center justify-center overflow-hidden bg-white select-none"
      aria-label="Animazione apertura diario SMEMO"
    >
      {/* Palco 3D con prospettiva realistica */}
      <div
        className="relative flex items-center justify-center"
        style={{ perspective: '1600px' }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, x: 0 }}
          animate={
            phase === 'zoom'
              ? { scale: 5.4, opacity: 1, x: '2%' }
              : { scale: 1, opacity: 1, x: '28%' }
          }
          transition={
            phase === 'zoom'
              ? { duration: 0.62, ease: [0.55, 0.05, 0.2, 1] }
              : {
                  scale: { duration: 0.32, ease: 'easeOut' },
                  opacity: { duration: 0.28, ease: 'easeOut' },
                  x: { delay: 0.32, duration: 0.7, ease: [0.4, 0, 0.2, 1] },
                }
          }
          className="relative aspect-[597/814] w-[200px] sm:w-[245px]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Ombra morbida sotto l'agenda */}
          <div
            className="pointer-events-none absolute -inset-x-3 -bottom-4 top-3 rounded-xl bg-black/15 blur-xl"
            style={{ transform: 'translateZ(-10px)' }}
          />

          {/* Spessore cartaceo del blocco pagine sul lato destro */}
          <div
            className="pointer-events-none absolute top-[3px] -right-[7px] bottom-[3px] w-[7px] rounded-r-sm border-y border-r border-black/25 bg-gradient-to-r from-zinc-200 via-white to-zinc-300"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to right, #e4e4e7 0px, #ffffff 1px, #d4d4d8 2px)',
            }}
          />

          {/* Pagina finale fissa a quadretti (destinazione dello zoom-in) */}
          <div
            className="absolute inset-0 overflow-hidden rounded-r-md border-2 border-[#080808] shadow-inner"
            style={QUADRETTI_STYLE}
          >
            {/* Ombra della rilegatura sinistra */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/18 to-transparent" />
            {/* Barra tricolore SMEMO in testa */}
            <div className="flex h-1.5 w-full border-b border-[#080808]">
              <span className="flex-1 bg-[#FEC502]" />
              <span className="flex-1 bg-[#23B5D7]" />
              <span className="flex-1 bg-[#E75792]" />
            </div>
            {/* Contenuto minimalista della pagina aperta */}
            <div className="flex h-full flex-col justify-between p-5 pt-6">
              <div className="space-y-3">
                <img
                  src="./smemo-logo.png"
                  alt="SMEMO"
                  className="h-5 w-auto object-contain opacity-90"
                />
                <div className="h-1.5 w-2/3 rounded-full bg-[#FEC502]" />
                <div className="space-y-2 pt-2">
                  <div className="h-1.5 w-5/6 rounded-full bg-black/12" />
                  <div className="h-1.5 w-3/4 rounded-full bg-black/10" />
                  <div className="h-1.5 w-4/5 rounded-full bg-black/10" />
                </div>
              </div>
              <div className="flex items-center justify-end gap-1.5 pb-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FEC502]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#23B5D7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#E75792]" />
              </div>
            </div>
          </div>

          {/* 5 Pagine a quadretti che si sfogliano in sequenza rapida */}
          {FLIP_PAGES.map((page, idx) => (
            <motion.div
              key={page.id}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: -172 }}
              transition={{
                delay: page.delay,
                duration: 0.46,
                ease: [0.42, 0, 0.2, 1],
              }}
              className="absolute inset-0 origin-left"
              style={{
                transformStyle: 'preserve-3d',
                zIndex: FLIP_PAGES.length - idx + 2,
              }}
            >
              {/* Fronte pagina */}
              <div
                className="absolute inset-0 overflow-hidden rounded-r-md border border-black/25 shadow-sm"
                style={{
                  ...QUADRETTI_STYLE,
                  backfaceVisibility: 'hidden',
                }}
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/15 to-transparent" />
                {/* Segnalibro laterale colorato SMEMO */}
                <span
                  className="absolute right-0 h-6 w-2 rounded-l-sm border-y border-l border-[#080808]"
                  style={{ top: page.tabTop, backgroundColor: page.tabColor }}
                />
                {/* Accenno grafico pagina diario */}
                <div className="space-y-2.5 p-5 pt-7">
                  <div
                    className="h-2 rounded-sm border border-[#080808]"
                    style={{ width: page.headerWidth, backgroundColor: page.tabColor }}
                  />
                  <div className="h-1.5 w-4/5 rounded-full bg-black/12" />
                  <div className="h-1.5 w-2/3 rounded-full bg-black/10" />
                  <div className="h-1.5 w-3/4 rounded-full bg-black/10" />
                </div>
              </div>

              {/* Retro pagina (visibile a pagina sfogliata) */}
              <div
                className="absolute inset-0 overflow-hidden rounded-l-md border border-black/20"
                style={{
                  ...QUADRETTI_STYLE,
                  backgroundColor: '#f4f4f5',
                  transform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                }}
              >
                <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-black/15 to-transparent" />
              </div>
            </motion.div>
          ))}

          {/* Copertina rigida frontale SMEMO 27 che si apre per prima */}
          <motion.div
            initial={{ rotateY: 0 }}
            animate={{ rotateY: -176 }}
            transition={{
              delay: 0.30,
              duration: 0.72,
              ease: [0.38, 0, 0.18, 1],
            }}
            className="absolute inset-0 origin-left"
            style={{
              transformStyle: 'preserve-3d',
              zIndex: 20,
            }}
          >
            {/* Esterno copertina (immagine SMEMO 27 reale) */}
            <div
              className="absolute inset-0 overflow-hidden rounded-r-md border border-black/30 bg-[#1a1a1a] shadow-2xl"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <img
                src="./smemo-cover.jpg"
                alt="Copertina Agenda SMEMO"
                draggable={false}
                className="h-full w-full object-cover"
              />
              {/* Riflesso verticale lungo il dorso */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-white/15 via-black/25 to-transparent" />
            </div>

            {/* Interno copertina */}
            <div
              className="absolute inset-0 overflow-hidden rounded-l-md border border-black/40 bg-[#161616]"
              style={{
                transform: 'rotateY(180deg)',
                backfaceVisibility: 'hidden',
              }}
            >
              <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-black/50 to-transparent" />
              <div className="flex h-full items-end justify-start p-4">
                <img
                  src="./smemo-icon.png"
                  alt=""
                  className="h-6 w-6 object-contain opacity-25 brightness-0 invert"
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottone discreto per saltare */}
      <button
        type="button"
        onClick={onFinish}
        className="fixed right-5 bottom-5 rounded-lg border-2 border-[#080808] bg-white px-3 py-1.5 text-[11px] font-black uppercase text-[#080808] opacity-65 shadow-[2px_2px_0px_#080808] transition hover:opacity-100 pb-safe"
      >
        Salta →
      </button>
    </motion.div>
  );
};
