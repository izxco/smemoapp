import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { ExamItem } from '@/core/db/types';
import type { SectionId } from '@/shared/types/navigation';
import type { ProfilePreset } from '@/shared/data/profiles';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { ModuleStickerIcon, ScallopedBadge } from '@/shared/components/brand/SmemoStickers';

export interface DashboardStats {
  totalCfu: number;
  weightedAvg: number;
  degreeBase: number;
  dueCards: number;
  passedCount: number;
  activeExamsCount: number;
  notesCount: number;
  whiteboardsCount: number;
  eventsCount: number;
  nextExam: { exam: ExamItem; days: number } | null;
}

interface KpiStatsGridProps {
  stats: DashboardStats;
  degreeTargetCfu: number;
  profile: ProfilePreset;
  onNavigate: (section: SectionId) => void;
}

const KPI_CARD_CLS =
  'smemo-spring-card group relative overflow-hidden rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] p-4 text-left hover:border-[var(--smemo-ink)] dark:hover:border-[#FEC502]';

export const KpiStatsGrid: React.FC<KpiStatsGridProps> = ({
  stats,
  degreeTargetCfu,
  profile,
  onNavigate,
}) => {
  const go = (section: SectionId) => {
    playSmemoSound('pop');
    onNavigate(section);
  };

  if (!profile.showAcademicKpis) {
    return (
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => go('appunti')}
          className={`${KPI_CARD_CLS} bg-[#23B5D7]/[0.07] dark:bg-[#23B5D7]/[0.08]`}
        >
          <span className="absolute inset-x-0 top-0 h-1 bg-[#23B5D7]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0e7490] dark:text-[#6AD9F9]">
              Note
            </span>
            <ModuleStickerIcon section="appunti" className="h-9 w-9 drop-shadow-xs" />
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <ScallopedBadge variant="cyan" size="md" value={String(stats.notesCount)} tilt="left" />
            <span className="text-xs font-medium text-[var(--smemo-text-muted)]">Pagine</span>
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-[var(--smemo-text-muted)]">
            Salvate offline
          </div>
        </button>

        <button
          type="button"
          onClick={() => go('kanban')}
          className={`${KPI_CARD_CLS} bg-[#FEC502]/[0.10] dark:bg-[#FEC502]/[0.08]`}
        >
          <span className="absolute inset-x-0 top-0 h-1 bg-[#FEC502]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#926900] dark:text-[#FEC502]">
              Bacheca
            </span>
            <ModuleStickerIcon section="kanban" className="h-9 w-9 drop-shadow-xs" />
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <ScallopedBadge
              variant="yellow"
              size="md"
              value={String(stats.activeExamsCount)}
              tilt="right"
            />
            <span className="text-xs font-medium text-[var(--smemo-text-muted)]">Attive</span>
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-[var(--smemo-text-muted)]">
            Attività in corso
          </div>
        </button>

        <button
          type="button"
          onClick={() => go('calendario')}
          className={`${KPI_CARD_CLS} bg-[#E75792]/[0.08] dark:bg-[#E75792]/[0.09]`}
        >
          <span className="absolute inset-x-0 top-0 h-1 bg-[#E75792]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#be185d] dark:text-[#FF66B8]">
              Agenda
            </span>
            <ModuleStickerIcon section="calendario" className="h-9 w-9 drop-shadow-xs" />
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <ScallopedBadge
              variant="pink"
              size="md"
              value={String(stats.eventsCount)}
              tilt="left"
            />
            <span className="text-xs font-medium text-[var(--smemo-text-muted)]">Impegni</span>
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-[var(--smemo-text-muted)]">
            Pianificati
          </div>
        </button>

        <button
          type="button"
          onClick={() => go('lavagna')}
          className={`${KPI_CARD_CLS} bg-[#23B5D7]/[0.05] dark:bg-white/[0.04]`}
        >
          <span className="absolute inset-x-0 top-0 h-1 bg-[var(--smemo-ink)]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Lavagne
            </span>
            <ModuleStickerIcon section="lavagna" className="h-9 w-9 drop-shadow-xs" />
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <ScallopedBadge
              variant="ink"
              size="md"
              value={String(stats.whiteboardsCount)}
              tilt="right"
            />
            <span className="text-xs font-medium text-[var(--smemo-text-muted)]">Tavole</span>
          </div>
          <div className="mt-1.5 text-[11px] font-medium text-[var(--smemo-text-muted)]">
            Mappe e schizzi
          </div>
        </button>
      </div>
    );
  }

  const cfuPercent = Math.min(100, Math.round((stats.totalCfu / degreeTargetCfu) * 100));

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <button
        type="button"
        onClick={() => go('kanban')}
        className={`${KPI_CARD_CLS} bg-[#E75792]/[0.08] dark:bg-[#E75792]/[0.09]`}
      >
        <span className="absolute inset-x-0 top-0 h-1 bg-[#E75792]" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#be185d] dark:text-[#FF66B8]">
            {profile.id === 'superiori' ? 'Prossima Verifica' : 'Prossimo Appello'}
          </span>
          {stats.nextExam ? (
            <ScallopedBadge
              variant="pink"
              size="sm"
              value={stats.nextExam.days === 0 ? '!' : `${stats.nextExam.days}g`}
              tilt="right"
            />
          ) : (
            <ModuleStickerIcon section="kanban" className="h-8 w-8" />
          )}
        </div>
        {stats.nextExam ? (
          <>
            <div className="font-display mt-2 text-2xl text-[#E75792]">
              {stats.nextExam.days === 0
                ? 'OGGI'
                : stats.nextExam.days === 1
                  ? 'DOMANI'
                  : `TRA ${stats.nextExam.days} GG`}
            </div>
            <div className="mt-1 truncate text-xs font-medium text-[var(--smemo-text)]">
              {stats.nextExam.exam.name}
            </div>
          </>
        ) : (
          <div className="mt-3 text-xs text-[var(--smemo-text-muted)]">Nessuna data fissata</div>
        )}
      </button>

      <button
        type="button"
        onClick={() => go('libretto')}
        className={`${KPI_CARD_CLS} bg-[#23B5D7]/[0.07] dark:bg-[#23B5D7]/[0.08]`}
      >
        <span className="absolute inset-x-0 top-0 h-1 bg-[#23B5D7]" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0e7490] dark:text-[#6AD9F9]">
            Media Voti
          </span>
          <ModuleStickerIcon section="libretto" className="h-8 w-8" />
        </div>
        <div className="font-display mt-2 text-2xl">
          {stats.weightedAvg > 0 ? stats.weightedAvg.toFixed(2) : '—'}
        </div>
        <div className="mt-1 text-xs text-[var(--smemo-text-muted)]">
          {profile.id === 'universita'
            ? `Base: ${stats.degreeBase > 0 ? `${stats.degreeBase.toFixed(1)}/110` : '—'}`
            : `${stats.passedCount} registrati`}
        </div>
      </button>

      <button
        type="button"
        onClick={() => go('libretto')}
        className={`${KPI_CARD_CLS} bg-[#FEC502]/[0.10] dark:bg-[#FEC502]/[0.08]`}
      >
        <span className="absolute inset-x-0 top-0 h-1 bg-[#FEC502]" />
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#926900] dark:text-[#FEC502]">
          {profile.id === 'universita' ? `CFU · ${cfuPercent}%` : 'Completati'}
        </span>
        <div className="font-display mt-2 text-2xl">
          {profile.id === 'universita' ? (
            <>
              {stats.totalCfu}
              <span className="ml-1 font-sans text-xs font-medium text-[var(--smemo-text-muted)]">
                / {degreeTargetCfu}
              </span>
            </>
          ) : (
            stats.passedCount
          )}
        </div>
        {profile.id === 'universita' && (
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/12">
            <div className="h-full bg-[#FEC502] transition-all" style={{ width: `${cfuPercent}%` }} />
          </div>
        )}
      </button>

      <button
        type="button"
        onClick={() => go('flashcard')}
        className={`${KPI_CARD_CLS} bg-[#E75792]/[0.06] dark:bg-[#23B5D7]/[0.06]`}
      >
        <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#FEC502] via-[#23B5D7] to-[#E75792]" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
            Ripasso
          </span>
          <ModuleStickerIcon section="flashcard" className="h-8 w-8" />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <ScallopedBadge
            variant={stats.dueCards > 0 ? 'pink' : 'cyan'}
            size="md"
            value={String(stats.dueCards)}
            tilt="left"
          />
          <span className="font-sans text-xs font-medium text-[var(--smemo-text-muted)]">
            schede
          </span>
        </div>
        <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#E75792]">
          <span>Inizia</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </div>
      </button>
    </div>
  );
};
