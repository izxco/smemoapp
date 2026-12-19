import React from 'react';
import { motion } from 'motion/react';
import { Plus, SlidersHorizontal } from 'lucide-react';
import { formatItalianDate } from '@/shared/lib/utils';
import type { ProfilePreset } from '@/shared/data/profiles';
import {
  SmemoWordmark,
  TricolorBar,
} from '@/shared/components/brand/BrandAssets';

interface DashboardHeroProps {
  studentName: string;
  profile: ProfilePreset;
  onCreateNote: () => void;
  onOpenCustomize: () => void;
}

export const DashboardHero: React.FC<DashboardHeroProps> = ({
  studentName,
  profile,
  onCreateNote,
  onOpenCustomize,
}) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="smemo-paper-card relative overflow-hidden bg-[var(--smemo-surface-elevated)]"
    >
      <div className="flex flex-col gap-6 p-4 sm:p-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <SmemoWordmark variant="black" size="sm" className="dark:brightness-0 dark:invert" />
            <span className="h-4 w-px bg-[var(--smemo-border)]" aria-hidden="true" />
            <span className="font-hand text-[16px] capitalize text-[var(--smemo-text-muted)]">
              {formatItalianDate()}
            </span>
          </div>

          <h1 className="font-display text-2xl uppercase text-[var(--smemo-text)] sm:text-3xl">
            {profile.heroTitle}
          </h1>

          <p className="line-clamp-2 text-sm text-[var(--smemo-text-muted)]">
            {profile.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onCreateNote}
              className="smemo-pop-btn inline-flex items-center gap-2 bg-[#FEC502] px-4 py-2 text-xs font-bold uppercase text-[#111111]"
            >
              <Plus className="h-4 w-4" />
              Nuova Nota
            </button>

            <button
              type="button"
              onClick={onOpenCustomize}
              className="smemo-spring-press inline-flex items-center gap-1.5 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-xs font-semibold text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Personalizza
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 pt-0.5 text-[11px] font-semibold text-[var(--smemo-text-muted)] md:hidden">
            <span className="inline-flex h-2 w-3.5 overflow-hidden rounded-[2px] border border-black/15" aria-hidden="true">
              <span className="flex-1 bg-[#009246]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#CE2B37]" />
            </span>
            <span>100% Made in Italy · I tuoi dati restano tuoi</span>
          </div>
        </div>

        <div className="hidden shrink-0 flex-col items-end gap-2 md:flex">
          <span className="smemo-spring-card rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-1 text-xs font-medium text-[var(--smemo-text)]">
            {profile.emoji} {studentName}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--smemo-text-muted)]">
            <span className="inline-flex h-2 w-3.5 overflow-hidden rounded-[2px] border border-black/15" aria-hidden="true">
              <span className="flex-1 bg-[#009246]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#CE2B37]" />
            </span>
            100% Made in Italy
          </span>
          <span className="text-[11px] text-[var(--smemo-text-muted)]">
            I tuoi dati restano tuoi · Offline
          </span>
        </div>
      </div>
      <TricolorBar className="h-[3px]" />
    </motion.section>
  );
};
