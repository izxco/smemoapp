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
            onClick={() => {
              playSmemoSound('pop');
              scrollCarousel(-1);
            }}
            className="smemo-spring-press flex h-8 w-8 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)]"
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
            className="smemo-spring-press flex h-8 w-8 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)]"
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
              onClick={() => {
                playSmemoSound('pop');
                card.onOpen();
              }}
              className={cn(
                'smemo-spring-card group relative flex w-[252px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-lg border p-4 text-left sm:w-[276px] sm:p-5',
                isIntro
                  ? 'border-[#111111] bg-[#111111] text-white dark:border-[#FEC502]/60'
                  : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] text-[var(--smemo-text)] hover:border-[var(--smemo-ink)] dark:hover:border-[#FEC502]'
              )}
            >
              {!isIntro && (
                <span
                  className={cn(
                    'absolute inset-x-0 top-0 h-1',
                    card.burst === 'yellow'
                      ? 'bg-[#FEC502]'
                      : card.burst === 'blue'
                        ? 'bg-[#23B5D7]'
                        : 'bg-[#E75792]'
                  )}
                />
              )}
              <div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  {card.sectionKey ? (
                    <ModuleStickerIcon
                      section={card.sectionKey}
                      className="h-14 w-14 drop-shadow-[1.5px_1.5px_0px_rgba(17,17,17,0.2)] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
                    />
                  ) : (
                    <span
                      className={cn(
                        'flex h-12 w-12 items-center justify-center rounded-lg border border-[#111111]/20',
                        isIntro ? 'bg-[#FEC502] text-[#111111]' : card.accentBg
                      )}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                  )}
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
                  'mt-4 flex items-center justify-between border-t pt-3 text-xs font-bold uppercase tracking-wide',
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
