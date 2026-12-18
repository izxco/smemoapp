import React, { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export interface FeatureCardItem {
  id: string;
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
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg uppercase text-[var(--smemo-text)] sm:text-xl">
            I tuoi strumenti
          </h2>
          <p className="text-xs text-[var(--smemo-text-muted)]">
            Apri subito uno dei moduli attivi nel tuo diario
          </p>
        </div>

        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollCarousel(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)]"
            aria-label="Scorri a sinistra"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollCarousel(1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)]"
            aria-label="Scorri a destra"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={carouselRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          const isIntro = card.isIntro;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onOpen}
              className={cn(
                'group relative flex w-[248px] shrink-0 snap-start flex-col justify-between rounded-lg border p-4 text-left transition sm:w-[272px] sm:p-5',
                isIntro
                  ? 'border-[#111111] bg-[#111111] text-white hover:opacity-95'
                  : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] hover:border-[var(--smemo-ink)]'
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-md',
                      isIntro ? 'bg-[#FEC502] text-[#111111]' : card.accentBg
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span
                    className={cn(
                      'rounded-md px-2 py-0.5 text-[11px] font-medium',
                      isIntro ? 'bg-white/12 text-[#FEC502]' : card.accentSoft
                    )}
                  >
                    {card.metric}
                  </span>
                </div>

                <h3
                  className={cn(
                    'font-display mt-4 text-base uppercase',
                    isIntro ? 'text-white' : 'text-[var(--smemo-text)]'
                  )}
                >
                  {card.title}
                </h3>
                <p
                  className={cn(
                    'mt-1 line-clamp-2 text-xs leading-relaxed',
                    isIntro ? 'text-zinc-300' : 'text-[var(--smemo-text-muted)]'
                  )}
                >
                  {card.subtitle}
                </p>
              </div>

              <div
                className={cn(
                  'mt-4 flex items-center justify-between border-t pt-3 text-xs font-semibold',
                  isIntro ? 'border-white/15 text-[#FEC502]' : 'border-[var(--smemo-border-subtle)] text-[var(--smemo-text)]'
                )}
              >
                <span>{card.cta}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
