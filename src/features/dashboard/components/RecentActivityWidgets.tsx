import React from 'react';
import { BookMarked, CalendarClock, FileText, Kanban } from 'lucide-react';
import type { CalendarEventItem, NotePage } from '@/core/db/types';
import type { SectionId } from '@/shared/types/navigation';
import { cn } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface RecentNotesCardProps {
  notes: NotePage[];
  onNavigate: (section: SectionId, targetId?: string) => void;
}

export const RecentNotesCard: React.FC<RecentNotesCardProps> = ({ notes, onNavigate }) => (
  <div className="smemo-paper-card relative overflow-hidden bg-[var(--smemo-surface-elevated)] p-4 sm:p-6">
    <span className="absolute inset-x-0 top-0 h-1 bg-[#23B5D7]" />
    <div className="mb-4 flex items-center justify-between pt-0.5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#111111]/20 bg-[#23B5D7] text-[#111111]">
          <FileText className="h-4 w-4" />
        </span>
        <h2 className="font-display text-base uppercase">Note recenti</h2>
      </div>
      <button
        type="button"
        onClick={() => {
          playSmemoSound('pop');
          onNavigate('appunti');
        }}
        className="smemo-spring-press text-xs font-semibold text-[#0e7490] transition hover:underline dark:text-[#6AD9F9]"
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
            onClick={() => {
              playSmemoSound('pop');
              onNavigate('appunti', n.id);
            }}
            className="smemo-spring-card flex items-start gap-3 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-3 text-left hover:border-[var(--smemo-ink)] dark:hover:border-[#23B5D7]"
          >
            <span className="text-2xl">{n.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{n.title}</div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#23B5D7]">{n.course}</div>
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
  <div className="smemo-paper-card relative overflow-hidden bg-[var(--smemo-surface-elevated)] p-4 sm:p-6">
    <span className="absolute inset-x-0 top-0 h-1 bg-[#E75792]" />
    <div className="mb-4 flex items-center justify-between pt-0.5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#111111]/20 bg-[#E75792] text-white">
          <CalendarClock className="h-4 w-4" />
        </span>
        <h3 className="font-display text-base uppercase">In Agenda</h3>
      </div>
      <button
        type="button"
        onClick={() => {
          playSmemoSound('pop');
          onNavigate('calendario');
        }}
        className="smemo-spring-press text-xs font-semibold text-[#be185d] transition hover:underline dark:text-[#FF66B8]"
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
              onClick={() => {
                playSmemoSound('pop');
                onNavigate('calendario');
              }}
              className="smemo-spring-card flex cursor-pointer items-start gap-2.5 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-2.5 hover:border-[var(--smemo-ink)]"
            >
              <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', dotColor)} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold">{ev.title}</div>
                <div className="text-[11px] text-[var(--smemo-text-muted)]">
                  {ev.start} {ev.location ? `· ${ev.location}` : ''}
                </div>
                {ev.paperRef && (
                  <div className="mt-1 inline-flex max-w-full items-center gap-1 rounded border border-[#111111]/20 bg-[#FEC502]/30 px-1.5 py-0.5 text-[10px] font-bold text-[#111111] dark:border-[#FEC502]/40 dark:text-[#FEC502]">
                    <BookMarked className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">{ev.paperRef}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    )}

    <button
      type="button"
      onClick={() => {
        playSmemoSound('pop');
        onNavigate('kanban');
      }}
      className="smemo-spring-press mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] py-2 text-xs font-semibold text-[var(--smemo-text)] transition hover:border-[var(--smemo-ink)] hover:bg-[#FEC502] hover:text-[#111111]"
    >
      <Kanban className="h-4 w-4 text-[#FEC502]" />
      {activeExamsCount} elementi in bacheca
    </button>
  </div>
);
