import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import type { SectionId } from '@/shared/types/navigation';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import {
  ModuleStickerIcon,
  ScallopedPlayBadge,
} from '@/shared/components/brand/SmemoStickers';

export interface FeatureCardItem {
  id: string;
  sectionKey?: SectionId;
  isIntro: boolean;
  title: string;
  subtitle: string;
  description: string;
  metric: string;
  engine: string;
  accentBg: string;
  accentSoft: string;
  burst: 'yellow' | 'blue' | 'red';
  icon: React.ComponentType<{ className?: string }>;
  cta: string;
  onOpen: () => void;
}

interface ModulesCarouselProps {
  cards: FeatureCardItem[];
}

export const ModulesCarousel: React.FC<ModulesCarouselProps> = ({ cards }) => {
  const carouselRef = useRef<HTMLDivElement>(null);

  const scrollCarousel = (direction: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 300, behavior: 'smooth' });
  };

  return (
    <section className="space-y-3 sm:space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base uppercase text-[var(--smemo-text)] sm:text-xl">
            I tuoi strumenti
          </h2>
          <p className="hidden text-xs text-[var(--smemo-text-muted)] sm:block">
            Apri subito uno dei moduli attivi nel tuo diario
          </p>
        </div>

        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => {
              playSmemoSound('pop');
              scrollCarousel(-1);
            }}
            className="smemo-spring-press flex h-9 w-9 items-center justify-center rounded-full border border-[var(--smemo-glass-border)] bg-[var(--smemo-glass-bg)] text-[var(--smemo-text)] backdrop-blur-md transition hover:border-[var(--smemo-ink)]/30"
            aria-label="Scorri a sinistra"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              playSmemoSound('pop');
              scrollCarousel(1);
            }}
            className="smemo-spring-press flex h-9 w-9 items-center justify-center rounded-full border border-[var(--smemo-glass-border)] bg-[var(--smemo-glass-bg)] text-[var(--smemo-text)] backdrop-blur-md transition hover:border-[var(--smemo-ink)]/30"
            aria-label="Scorri a destra"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={carouselRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:gap-4"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          const isIntro = card.isIntro;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                playSmemoSound('pop');
                card.onOpen();
              }}
              className={cn(
                'smemo-spring-card group relative flex w-[168px] shrink-0 snap-start flex-col justify-between overflow-hidden p-3.5 text-left sm:w-[276px] sm:p-5',
                isIntro
                  ? 'smemo-glass-dark text-white'
                  : 'smemo-glass-card text-[var(--smemo-text)] hover:border-[var(--smemo-ink)]/25 dark:hover:border-[#FEC502]/50'
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  {card.sectionKey ? (
                    <ModuleStickerIcon
                      section={card.sectionKey}
                      className="h-10 w-10 drop-shadow-[1.5px_1.5px_0px_rgba(17,17,17,0.2)] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3 sm:h-14 sm:w-14"
                    />
                  ) : (
                    <span
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-lg border border-[#111111]/20 sm:h-12 sm:w-12',
                        isIntro ? 'bg-[#FEC502] text-[#111111]' : card.accentBg
                      )}
                    >
                      <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    </span>
                  )}
                  <span
                    className={cn(
                      'hidden rounded-md px-2 py-0.5 text-[11px] font-medium sm:inline-block',
                      isIntro ? 'bg-white/12 text-[#FEC502]' : card.accentSoft
                    )}
                  >
                    {card.metric}
                  </span>
                </div>

                <h3
                  className={cn(
                    'font-display mt-3 text-sm uppercase sm:mt-4 sm:text-base',
                    isIntro ? 'text-white' : 'text-[var(--smemo-text)]'
                  )}
                >
                  {card.title}
                </h3>
                <p
                  className={cn(
                    'mt-1 hidden line-clamp-2 text-xs leading-relaxed sm:block',
                    isIntro ? 'text-zinc-300' : 'text-[var(--smemo-text-muted)]'
                  )}
                >
                  {card.subtitle}
                </p>
              </div>

              <div
                className={cn(
                  'mt-3 flex items-center justify-between border-t pt-2.5 text-[11px] font-bold uppercase tracking-wide sm:mt-4 sm:pt-3 sm:text-xs',
                  isIntro
                    ? 'border-white/15 text-[#FEC502]'
                    : 'border-[var(--smemo-border-subtle)] text-[var(--smemo-text)]'
                )}
              >
                <span>{card.cta}</span>
                <ScallopedPlayBadge
                  size="sm"
                  variant={
                    isIntro
                      ? 'yellow'
                      : card.burst === 'yellow'
                        ? 'yellow'
                        : card.burst === 'blue'
                          ? 'cyan'
                          : 'pink'
                  }
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
