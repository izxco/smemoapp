import React from 'react';
import { CalendarClock, FileText, Kanban } from 'lucide-react';
import type { CalendarEventItem, NotePage } from '@/core/db/types';
import type { SectionId } from '@/shared/types/navigation';
import { cn } from '@/shared/lib/utils';

interface RecentNotesCardProps {
  notes: NotePage[];
  onNavigate: (section: SectionId, targetId?: string) => void;
}

export const RecentNotesCard: React.FC<RecentNotesCardProps> = ({ notes, onNavigate }) => (
  <div className="smemo-paper-card bg-[var(--smemo-surface-elevated)] p-4 sm:p-6">
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-[#23B5D7]" />
        <h2 className="font-display text-base uppercase">Note recenti</h2>
      </div>
      <button
        type="button"
        onClick={() => onNavigate('appunti')}
        className="text-xs font-semibold text-[var(--smemo-text-muted)] transition hover:text-[var(--smemo-text)]"
      >
        Vedi tutte →
      </button>
    </div>
    {notes.length === 0 ? (
      <p className="font-hand py-4 text-center text-[15px] text-[var(--smemo-text-muted)]">
        Nessuna nota ancora. Inizia una pagina nuova quando vuoi.
      </p>
    ) : (
      <div className="grid gap-3 sm:grid-cols-2">
        {notes.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => onNavigate('appunti', n.id)}
            className="flex items-start gap-3 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-3 text-left transition hover:border-[var(--smemo-ink)]"
          >
            <span className="text-xl">{n.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{n.title}</div>
              <div className="mt-0.5 text-[11px] font-medium text-[#23B5D7]">{n.course}</div>
              <p className="mt-1 line-clamp-2 text-xs text-[var(--smemo-text-muted)]">
                {n.plainText || 'Pagina vuota'}
              </p>
            </div>
          </button>
        ))}
      </div>
    )}
  </div>
);

interface UpcomingAgendaCardProps {
  events: CalendarEventItem[];
  activeExamsCount: number;
  onNavigate: (section: SectionId) => void;
}

export const UpcomingAgendaCard: React.FC<UpcomingAgendaCardProps> = ({
  events,
  activeExamsCount,
  onNavigate,
}) => (
  <div className="smemo-paper-card bg-[var(--smemo-surface-elevated)] p-4 sm:p-6">
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-[#E75792]" />
        <h3 className="font-display text-base uppercase">In Agenda</h3>
      </div>
      <button
        type="button"
        onClick={() => onNavigate('calendario')}
        className="text-xs font-semibold text-[var(--smemo-text-muted)] transition hover:text-[var(--smemo-text)]"
      >
        Calendario →
      </button>
    </div>

    {events.length === 0 ? (
      <p className="font-hand text-[15px] text-[var(--smemo-text-muted)]">
        Nessun impegno in calendario oggi.
      </p>
    ) : (
      <div className="space-y-2">
        {events.slice(0, 4).map((ev) => {
          const dotColor =
            ev.category === 'appello'
              ? 'bg-[#E75792]'
              : ev.category === 'studio'
                ? 'bg-[#FEC502]'
                : 'bg-[#23B5D7]';
          return (
            <div
              key={ev.id}
              onClick={() => onNavigate('calendario')}
              className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-2.5 transition hover:border-[var(--smemo-ink)]"
            >
              <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', dotColor)} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold">{ev.title}</div>
                <div className="text-[11px] text-[var(--smemo-text-muted)]">
                  {ev.start} {ev.location ? `· ${ev.location}` : ''}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    )}

    <button
      type="button"
      onClick={() => onNavigate('kanban')}
      className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] py-2 text-xs font-semibold text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)] hover:bg-[#FEC502] hover:text-[#111111]"
    >
      <Kanban className="h-3.5 w-3.5" />
      {activeExamsCount} elementi in bacheca
    </button>
  </div>
);
