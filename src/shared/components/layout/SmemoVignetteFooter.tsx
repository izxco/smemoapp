import React, { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  SMEMO_VIGNETTES,
  getDailyVignetteIndex,
  type VignetteIllustrationKey,
} from '@/shared/data/vignettes';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { SelectionBoxFrame } from '@/shared/components/brand/SmemoStickers';

const VignetteSketchSvg: React.FC<{
  kind: VignetteIllustrationKey;
  className?: string;
}> = ({ kind, className = 'h-full w-full' }) => {
  switch (kind) {
    case 'coffee':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <path d="M26 20C26 14 30 14 30 10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M38 19C38 13 42 13 42 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18 30H54V48C54 57 46 63 36 63C26 63 18 57 18 48V30Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M54 35H60C64 35 66 38 66 42C66 46 63 49 59 49H54" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 67H58" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="30" cy="43" r="2" fill="currentColor" />
          <circle cx="42" cy="43" r="2" fill="currentColor" />
          <path d="M32 50C34 52 38 52 40 50" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'alarm':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <circle cx="40" cy="44" r="21" stroke="currentColor" strokeWidth="2.4" />
          <path d="M22 24L15 19M58 24L65 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 20C23 16 29 16 32 20" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M48 20C51 16 57 16 60 20" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M40 32V44L49 48" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M28 63L24 68M52 63L56 68" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'idea':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <path d="M40 12V17M19 21L23 25M61 21L57 25M13 40H18M62 40H67" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M40 23C30.5 23 24 30 24 39C24 45 27.5 49.5 31 53C32.5 54.5 33 56 33.5 58H46.5C47 56 47.5 54.5 49 53C52.5 49.5 56 45 56 39C56 30 49.5 23 40 23Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M34 63H46M36 68H44" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 41L39 45L46 36" stroke="#FEC502" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'hourglass':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <path d="M22 16H58M22 64H58" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M27 16V26C27 33 35 37 40 40C45 37 53 33 53 26V16" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M27 64V54C27 47 35 43 40 40C45 43 53 47 53 54V64" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M34 59H46L40 51L34 59Z" fill="#FEC502" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'notebook':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <rect x="20" y="14" width="42" height="52" rx="4" stroke="currentColor" strokeWidth="2.4" />
          <path d="M29 14V66" stroke="currentColor" strokeWidth="2" />
          <path d="M16 24H23M16 34H23M16 44H23M16 54H23" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 28H53M36 37H50M36 46H46" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M47 52C49 49 53 49 54 53C55 56 50 58 47 52Z" fill="#E75792" />
        </svg>
      );
    case 'pencil':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <path d="M51 17L63 29L30 62L16 64L18 50L51 17Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M45 23L57 35" stroke="currentColor" strokeWidth="2.2" />
          <path d="M18 50L30 62" stroke="currentColor" strokeWidth="2.2" />
          <path d="M22 65C32 68 42 63 54 66C59 67 63 65 65 63" stroke="#23B5D7" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
};

interface SmemoVignetteFooterProps {
  maxWidthClass?: string;
}

export const SmemoVignetteFooter: React.FC<SmemoVignetteFooterProps> = ({
  maxWidthClass = 'max-w-5xl',
}) => {
  const [index, setIndex] = useState(() => getDailyVignetteIndex());
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const vignette = SMEMO_VIGNETTES[index] ?? SMEMO_VIGNETTES[0];

  const handleNext = () => {
    playSmemoSound('pop');
    setIndex((prev) => (prev + 1) % SMEMO_VIGNETTES.length);
  };

  return (
    <>
      <footer
        aria-label="Vignetta del giorno SMEMO"
        className={`mx-auto mt-10 w-full ${maxWidthClass} border-t border-dashed border-[var(--smemo-border-strong)] pt-6 pb-8`}
      >
        <SelectionBoxFrame hoverOnly badgeText="Vignetta" className="rounded-sm">
          <div className="flex items-center justify-between gap-4 rounded-sm border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)]/90 px-4 py-3">
            {/* Miniatura cliccabile */}
            <button
              type="button"
              onClick={() => {
                playSmemoSound('pop');
                setLightboxOpen(true);
              }}
              title="Ingrandisci vignetta"
              className="smemo-spring-press flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-1.5 text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)]"
            >
              {vignette.imageUrl ? (
                <img
                  src={vignette.imageUrl}
                  alt={vignette.title}
                  className="h-full w-full object-contain"
                />
              ) : (
                <VignetteSketchSvg kind={vignette.illustrationKey} />
              )}
            </button>

            {/* Testo vignetta in Patrick Hand (leggibile >= 16px) */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                <span>Vignetta del giorno</span>
                <span>·</span>
                <span>{vignette.title}</span>
              </div>
              <p className="font-hand mt-0.5 text-[16px] leading-snug text-[var(--smemo-text)] sm:text-[17px]">
                {vignette.caption}
              </p>
              <span className="text-[11px] text-[var(--smemo-text-muted)]">{vignette.credit}</span>
            </div>

            {/* Pulsante discreto cambio vignetta */}
            <button
              type="button"
              onClick={handleNext}
              title="Mostra un'altra vignetta"
              aria-label="Mostra un'altra vignetta"
              className="smemo-spring-press flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)] transition hover:border-[var(--smemo-ink)] hover:text-[var(--smemo-text)]"
            >
              <RefreshCw className="h-3.5 w-3.5 transition-transform duration-300 hover:rotate-180" />
            </button>
          </div>
        </SelectionBoxFrame>
      </footer>

      {/* Lightbox pulita al click sulla miniatura */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="smemo-paper-card w-full max-w-md overflow-hidden bg-[var(--smemo-surface-elevated)] p-6 text-center"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                {vignette.credit}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="rounded-md p-1 text-[var(--smemo-text-muted)] hover:bg-black/5 hover:text-[var(--smemo-text)]"
                aria-label="Chiudi vignetta"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="smemo-notebook-paper mx-auto flex h-48 w-48 items-center justify-center rounded-lg border border-[var(--smemo-border)] p-4 text-[var(--smemo-text)]">
              {vignette.imageUrl ? (
                <img
                  src={vignette.imageUrl}
                  alt={vignette.title}
                  className="h-full w-full object-contain"
                />
              ) : (
                <VignetteSketchSvg kind={vignette.illustrationKey} />
              )}
            </div>

            <h3 className="font-display mt-4 text-lg uppercase text-[var(--smemo-text)]">
              {vignette.title}
            </h3>
            <p className="font-hand mt-2 text-lg leading-snug text-[var(--smemo-text)]">
              {vignette.caption}
            </p>

            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--smemo-text)] transition hover:bg-[#FEC502] hover:text-[#111111]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Prossima vignetta
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
