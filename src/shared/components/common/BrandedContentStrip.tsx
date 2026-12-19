import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Backpack,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { openExternalUrl } from '@/core/platform/externalBrowser';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import {
  getActiveBrandedSlots,
  type BrandedIconKey,
  type BrandedPlacement,
} from '@/shared/data/brandedContent';

interface BrandedContentStripProps {
  placement: BrandedPlacement;
  title?: string;
  compact?: boolean;
  className?: string;
}

const ICON_MAP: Record<BrandedIconKey, React.ComponentType<{ className?: string }>> = {
  next: Zap,
  collab: Sparkles,
  backpack: Backpack,
  accessories: Tag,
};

/**
 * Strip discreta per slot Branded Content / Collezioni & Partner ufficiali.
 * Utilizza lo stesso adapter `openExternalUrl` (pronto per `@capacitor/browser` in Fase 2).
 */
export const BrandedContentStrip: React.FC<BrandedContentStripProps> = ({
  placement,
  title = 'In evidenza · Collezioni & Partner',
  compact = false,
  className,
}) => {
  const slots = useMemo(() => getActiveBrandedSlots(placement), [placement]);
  if (slots.length === 0) return null;

  return (
    <section
      aria-label="Contenuti in evidenza e collaborazioni"
      className={cn('space-y-3', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-sm uppercase tracking-wide text-[var(--smemo-text)] sm:text-base">
          {title}
        </h3>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
          Spazio Brand · smemoranda.it
        </span>
      </div>

      <div
        className={cn(
          'grid gap-3',
          compact ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        )}
      >
        {slots.map((slot) => {
          const Icon = ICON_MAP[slot.iconKey];
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => {
                playSmemoSound('pop');
                openExternalUrl(slot.url);
              }}
              className="smemo-glass-card smemo-spring-card group relative flex h-full flex-col overflow-hidden text-left hover:border-[var(--smemo-ink)]/30 dark:hover:border-[#FEC502]/50"
            >
              {slot.coverImageUrl ? (
                <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-[var(--smemo-border-subtle)] bg-black/5 dark:bg-white/5">
                  <img
                    src={slot.coverImageUrl}
                    alt={slot.title}
                    decoding="async"
                    className={cn(
                      'h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105',
                      slot.coverObjectPosition ?? 'object-center'
                    )}
                  />
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2 px-3.5 pt-3.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#111111]/15 dark:border-white/15"
                    style={{
                      backgroundColor: slot.accentColor,
                      color: slot.accentTextColor,
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
              )}

              <div
                className={cn(
                  'flex flex-1 flex-col justify-between gap-2.5',
                  compact ? 'p-3' : 'p-3.5'
                )}
              >
                <div className="space-y-1">
                  <span
                    className="inline-flex w-fit items-center rounded border border-black/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider dark:border-white/20"
                    style={{
                      backgroundColor: slot.accentColor,
                      color: slot.accentTextColor,
                    }}
                  >
                    {slot.badge}
                  </span>
                  <div className="font-display text-sm uppercase leading-tight text-[var(--smemo-text)] sm:text-base">
                    {slot.title}
                  </div>
                  {!compact && (
                    <p className="line-clamp-2 text-[11px] leading-snug text-[var(--smemo-text-muted)]">
                      {slot.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--smemo-border-subtle)] pt-2 text-[11px] font-bold uppercase text-[var(--smemo-text)]">
                  <span>{slot.ctaLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--smemo-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--smemo-text)]" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
