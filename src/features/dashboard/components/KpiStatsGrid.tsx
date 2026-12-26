import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { ExamItem } from '@/core/db/types';
import type { SectionId } from '@/shared/types/navigation';
import type { ProfilePreset, StudentLevel } from '@/shared/data/profiles';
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
  studentLevel: StudentLevel;
  onNavigate: (section: SectionId) => void;
}

const KPI_CARD_CLS =
  'smemo-glass-card smemo-spring-card group relative overflow-hidden p-3 text-left hover:border-[var(--smemo-ink)]/30 dark:hover:border-[#FEC502]/50 sm:p-5';

export const KpiStatsGrid: React.FC<KpiStatsGridProps> = ({
  stats,
  degreeTargetCfu,
  profile,
  studentLevel,
  onNavigate,
}) => {
  const isSuperiori = profile.id === 'studente' && studentLevel === 'superiori';
  const isUniversita = profile.id === 'studente' && studentLevel === 'universita';
  const go = (section: SectionId) => {
    playSmemoSound('pop');
    onNavigate(section);
  };

  if (!profile.showAcademicKpis) {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => go('appunti')}
          className={`${KPI_CARD_CLS} smemo-glass-tint-cyan`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0e7490] dark:text-[#6AD9F9]">
              Note
            </span>
            <ModuleStickerIcon section="appunti" className="h-7 w-7 drop-shadow-xs sm:h-9 sm:w-9" />
          </div>
          <div className="mt-1.5 flex items-center gap-2 sm:mt-2 sm:gap-2.5">
            <ScallopedBadge variant="cyan" size="md" value={String(stats.notesCount)} tilt="left" />
            <span className="text-xs font-medium text-[var(--smemo-text-muted)]">Pagine</span>
          </div>
          <div className="mt-1.5 hidden text-[11px] font-medium text-[var(--smemo-text-muted)] sm:block">
            Salvate offline
          </div>
        </button>

        <button
          type="button"
          onClick={() => go('kanban')}
          className={`${KPI_CARD_CLS} smemo-glass-tint-yellow`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#926900] dark:text-[#FEC502]">
              Bacheca
            </span>
            <ModuleStickerIcon section="kanban" className="h-7 w-7 drop-shadow-xs sm:h-9 sm:w-9" />
          </div>
          <div className="mt-1.5 flex items-center gap-2 sm:mt-2 sm:gap-2.5">
            <ScallopedBadge
              variant="yellow"
              size="md"
              value={String(stats.activeExamsCount)}
              tilt="right"
            />
            <span className="text-xs font-medium text-[var(--smemo-text-muted)]">Attive</span>
          </div>
          <div className="mt-1.5 hidden text-[11px] font-medium text-[var(--smemo-text-muted)] sm:block">
            Attività in corso
          </div>
        </button>

        <button
          type="button"
          onClick={() => go('calendario')}
          className={`${KPI_CARD_CLS} smemo-glass-tint-pink`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#be185d] dark:text-[#FF66B8]">
              Agenda
            </span>
            <ModuleStickerIcon section="calendario" className="h-7 w-7 drop-shadow-xs sm:h-9 sm:w-9" />
          </div>
          <div className="mt-1.5 flex items-center gap-2 sm:mt-2 sm:gap-2.5">
            <ScallopedBadge
              variant="pink"
              size="md"
              value={String(stats.eventsCount)}
              tilt="left"
            />
            <span className="text-xs font-medium text-[var(--smemo-text-muted)]">Impegni</span>
          </div>
          <div className="mt-1.5 hidden text-[11px] font-medium text-[var(--smemo-text-muted)] sm:block">
            Pianificati
          </div>
        </button>

        <button
          type="button"
          onClick={() => go('lavagna')}
          className={`${KPI_CARD_CLS} smemo-glass-tint-ink`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Lavagne
            </span>
            <ModuleStickerIcon section="lavagna" className="h-7 w-7 drop-shadow-xs sm:h-9 sm:w-9" />
          </div>
          <div className="mt-1.5 flex items-center gap-2 sm:mt-2 sm:gap-2.5">
            <ScallopedBadge
              variant="ink"
              size="md"
              value={String(stats.whiteboardsCount)}
              tilt="right"
            />
            <span className="text-xs font-medium text-[var(--smemo-text-muted)]">Tavole</span>
          </div>
          <div className="mt-1.5 hidden text-[11px] font-medium text-[var(--smemo-text-muted)] sm:block">
            Mappe e schizzi
          </div>
        </button>
      </div>
    );
  }

  const cfuPercent = Math.min(100, Math.round((stats.totalCfu / degreeTargetCfu) * 100));

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
      <button
        type="button"
        onClick={() => go('kanban')}
        className={`${KPI_CARD_CLS} smemo-glass-tint-pink`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#be185d] dark:text-[#FF66B8]">
            {isSuperiori ? 'Prossima Verifica' : 'Prossimo Appello'}
          </span>
          {stats.nextExam ? (
            <ScallopedBadge
              variant="pink"
              size="sm"
              value={stats.nextExam.days === 0 ? '!' : `${stats.nextExam.days}g`}
              tilt="right"
            />
          ) : (
            <ModuleStickerIcon section="kanban" className="h-7 w-7 sm:h-8 sm:w-8" />
          )}
        </div>
        {stats.nextExam ? (
          <>
            <div className="font-display mt-1.5 text-xl text-[#E75792] sm:mt-2 sm:text-2xl">
              {stats.nextExam.days === 0
                ? 'OGGI'
                : stats.nextExam.days === 1
                  ? 'DOMANI'
                  : `TRA ${stats.nextExam.days} GG`}
            </div>
            <div className="mt-0.5 truncate text-xs font-medium text-[var(--smemo-text)] sm:mt-1">
              {stats.nextExam.exam.name}
            </div>
          </>
        ) : (
          <div className="mt-2 text-xs text-[var(--smemo-text-muted)] sm:mt-3">Nessuna data</div>
        )}
      </button>

      <button
        type="button"
        onClick={() => go('libretto')}
        className={`${KPI_CARD_CLS} smemo-glass-tint-cyan`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0e7490] dark:text-[#6AD9F9]">
            Media Voti
          </span>
          <ModuleStickerIcon section="libretto" className="h-7 w-7 sm:h-8 sm:w-8" />
        </div>
        <div className="font-display mt-1.5 text-xl sm:mt-2 sm:text-2xl">
          {stats.weightedAvg > 0 ? stats.weightedAvg.toFixed(2) : '—'}
        </div>
        <div className="mt-0.5 text-[11px] text-[var(--smemo-text-muted)] sm:mt-1 sm:text-xs">
          {isUniversita
            ? `Base: ${stats.degreeBase > 0 ? `${stats.degreeBase.toFixed(1)}/110` : '—'}`
            : `${stats.passedCount} registrati`}
        </div>
      </button>

      <button
        type="button"
        onClick={() => go('libretto')}
        className={`${KPI_CARD_CLS} smemo-glass-tint-yellow`}
      >
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#926900] dark:text-[#FEC502]">
          {isUniversita ? `CFU · ${cfuPercent}%` : 'Completati'}
        </span>
        <div className="font-display mt-1.5 text-xl sm:mt-2 sm:text-2xl">
          {isUniversita ? (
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
        {isUniversita && (
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/10 sm:mt-2 sm:h-2 dark:bg-white/12">
            <div className="h-full bg-[#FEC502] transition-all" style={{ width: `${cfuPercent}%` }} />
          </div>
        )}
      </button>

      <button
        type="button"
        onClick={() => go('flashcard')}
        className={`${KPI_CARD_CLS} smemo-glass-tint-pink`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
            Ripasso
          </span>
          <ModuleStickerIcon section="flashcard" className="h-7 w-7 sm:h-8 sm:w-8" />
        </div>
        <div className="mt-1.5 flex items-center gap-2 sm:mt-2">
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
        <div className="mt-1 hidden items-center gap-1 text-xs font-semibold text-[#E75792] sm:inline-flex">
          <span>Inizia</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </div>
      </button>
    </div>
  );
};
