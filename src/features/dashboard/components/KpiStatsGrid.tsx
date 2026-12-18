import React from 'react';
import { ArrowRight, BookOpen, Calendar, Kanban, Layers, PenTool } from 'lucide-react';
import type { ExamItem } from '@/core/db/types';
import type { SectionId } from '@/shared/types/navigation';
import type { ProfilePreset } from '@/shared/data/profiles';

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
  'group relative overflow-hidden rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] p-4 text-left transition hover:border-[var(--smemo-ink)]';

export const KpiStatsGrid: React.FC<KpiStatsGridProps> = ({
  stats,
  degreeTargetCfu,
  profile,
  onNavigate,
}) => {
  if (!profile.showAcademicKpis) {
    return (
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <button type="button" onClick={() => onNavigate('appunti')} className={KPI_CARD_CLS}>
          <span className="absolute inset-x-0 top-0 h-[2px] bg-[#23B5D7]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Note
            </span>
            <BookOpen className="h-4 w-4 text-[#23B5D7]" />
          </div>
          <div className="font-display mt-2 text-2xl">{stats.notesCount}</div>
          <div className="mt-1 text-xs text-[var(--smemo-text-muted)]">Pagine salvate</div>
        </button>

        <button type="button" onClick={() => onNavigate('kanban')} className={KPI_CARD_CLS}>
          <span className="absolute inset-x-0 top-0 h-[2px] bg-[#FEC502]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Bacheca
            </span>
            <Kanban className="h-4 w-4 text-[#FEC502]" />
          </div>
          <div className="font-display mt-2 text-2xl">{stats.activeExamsCount}</div>
          <div className="mt-1 text-xs text-[var(--smemo-text-muted)]">Attività attive</div>
        </button>

        <button type="button" onClick={() => onNavigate('calendario')} className={KPI_CARD_CLS}>
          <span className="absolute inset-x-0 top-0 h-[2px] bg-[#E75792]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Agenda
            </span>
            <Calendar className="h-4 w-4 text-[#E75792]" />
          </div>
          <div className="font-display mt-2 text-2xl">{stats.eventsCount}</div>
          <div className="mt-1 text-xs text-[var(--smemo-text-muted)]">Impegni pianificati</div>
        </button>

        <button type="button" onClick={() => onNavigate('lavagna')} className={KPI_CARD_CLS}>
          <span className="absolute inset-x-0 top-0 h-[2px] bg-[var(--smemo-ink)]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Lavagne
            </span>
            <PenTool className="h-4 w-4 text-[var(--smemo-text-muted)]" />
          </div>
          <div className="font-display mt-2 text-2xl">{stats.whiteboardsCount}</div>
          <div className="mt-1 text-xs text-[var(--smemo-text-muted)]">Mappe e schizzi</div>
        </button>
      </div>
    );
  }

  const cfuPercent = Math.min(100, Math.round((stats.totalCfu / degreeTargetCfu) * 100));

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <button type="button" onClick={() => onNavigate('kanban')} className={KPI_CARD_CLS}>
        <span className="absolute inset-x-0 top-0 h-[2px] bg-[#E75792]" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
          {profile.id === 'superiori' ? 'Prossima Verifica' : 'Prossimo Appello'}
        </span>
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

      <button type="button" onClick={() => onNavigate('libretto')} className={KPI_CARD_CLS}>
        <span className="absolute inset-x-0 top-0 h-[2px] bg-[#23B5D7]" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
          Media Voti
        </span>
        <div className="font-display mt-2 text-2xl">
          {stats.weightedAvg > 0 ? stats.weightedAvg.toFixed(2) : '—'}
        </div>
        <div className="mt-1 text-xs text-[var(--smemo-text-muted)]">
          {profile.id === 'universita'
            ? `Base: ${stats.degreeBase > 0 ? `${stats.degreeBase.toFixed(1)}/110` : '—'}`
            : `${stats.passedCount} registrati`}
        </div>
      </button>

      <button type="button" onClick={() => onNavigate('libretto')} className={KPI_CARD_CLS}>
        <span className="absolute inset-x-0 top-0 h-[2px] bg-[#FEC502]" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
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
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
            <div className="h-full bg-[#FEC502] transition-all" style={{ width: `${cfuPercent}%` }} />
          </div>
        )}
      </button>

      <button type="button" onClick={() => onNavigate('flashcard')} className={KPI_CARD_CLS}>
        <span className="absolute inset-x-0 top-0 h-[2px] bg-[var(--smemo-ink)]" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--smemo-text-muted)]">
            Ripasso
          </span>
          <Layers className="h-4 w-4 text-[#23B5D7]" />
        </div>
        <div className="font-display mt-2 text-2xl">
          {stats.dueCards}
          <span className="ml-1 font-sans text-xs font-medium text-[var(--smemo-text-muted)]">
            schede
          </span>
        </div>
        <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#E75792]">
          <span>Inizia</span>
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </div>
      </button>
    </div>
  );
};
