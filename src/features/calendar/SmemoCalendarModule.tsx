import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Temporal } from 'temporal-polyfill';
import { ScheduleXCalendar, useCalendarApp } from '@schedule-x/react';
import {
  createViewDay,
  createViewList,
  createViewMonthGrid,
  createViewWeek,
  type CalendarEventExternal,
} from '@schedule-x/calendar';
import '@schedule-x/theme-default/dist/index.css';
import { BookMarked, CalendarPlus, MapPin, Trash2, X } from 'lucide-react';
import { db, isActiveRecord } from '@/core/db/database';
import {
  createCalendarEvent,
  deleteCalendarEvent,
} from '@/core/domain/workspaceService';
import { EntityLinksBar } from '@/shared/components/common/EntityLinksBar';
import type { SectionId } from '@/shared/types/navigation';
import type { CalendarCategory, CalendarEventItem } from '@/core/db/types';
import type { ProfilePresetId, StudentLevel } from '@/shared/data/profiles';
import { getCalendarCopy } from '@/shared/data/profileCopy';
import { SectionPrimaryCta } from '@/shared/components/common/SectionPrimaryCta';
import { uid } from '@/shared/lib/utils';

const TIMEZONE = 'Europe/Rome';

function toZonedDateTime(dateTimeStr: string): Temporal.ZonedDateTime {
  const [datePart, timePart = '09:00'] = dateTimeStr.trim().split(' ');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  return Temporal.ZonedDateTime.from({
    year: year || new Date().getFullYear(),
    month: month || 1,
    day: day || 1,
    hour: Number.isNaN(hour) ? 9 : hour,
    minute: Number.isNaN(minute) ? 0 : minute,
    timeZone: TIMEZONE,
  });
}

function mapToScheduleX(items: CalendarEventItem[]): CalendarEventExternal[] {
  return items.map((ev) => ({
    id: ev.id,
    title: ev.title,
    start: toZonedDateTime(ev.start),
    end: toZonedDateTime(ev.end),
    calendarId: ev.category,
    location: ev.location,
    description: ev.description,
  }));
}

interface CalendarModuleProps {
  isDark: boolean;
  profileId: ProfilePresetId;
  studentLevel: StudentLevel;
  onNavigate?: (section: SectionId, targetId?: string) => void;
}

export const SmemoCalendarModule: React.FC<CalendarModuleProps> = ({
  isDark,
  profileId,
  studentLevel,
  onNavigate,
}) => {
  const copy = useMemo(() => getCalendarCopy(profileId, studentLevel), [profileId, studentLevel]);
  const events =
    useLiveQuery(
      async () => (await db.calendarEvents.orderBy('start').toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const [showModal, setShowModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventItem | null>(null);
  const [paperFilterOnly, setPaperFilterOnly] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    title: '',
    date: todayIso,
    startTime: '10:00',
    endTime: '12:00',
    category: 'lezione' as CalendarCategory,
    location: '',
    description: '',
    paperRef: '',
  });

  const eventsWithPaperCount = useMemo(
    () => events.filter((e) => Boolean(e.paperRef?.trim())).length,
    [events]
  );

  const displayedEvents = useMemo(
    () =>
      paperFilterOnly ? events.filter((e) => Boolean(e.paperRef?.trim())) : events,
    [events, paperFilterOnly]
  );

  const eventsMap = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  const calendar = useCalendarApp({
    locale: 'it-IT',
    timezone: TIMEZONE,
    isDark,
    views: [createViewWeek(), createViewMonthGrid(), createViewDay(), createViewList()],
    defaultView: 'week',
    events: [],
    calendars: {
      lezione: {
        colorName: 'lezione',
        lightColors: { main: '#23B5D7', container: '#cffafe', onContainer: '#080808' },
        darkColors: { main: '#6AD9F9', container: '#164e63', onContainer: '#ecfeff' },
      },
      appello: {
        colorName: 'appello',
        lightColors: { main: '#E75792', container: '#fce7f3', onContainer: '#080808' },
        darkColors: { main: '#FF66B8', container: '#831843', onContainer: '#fdf2f8' },
      },
      studio: {
        colorName: 'studio',
        lightColors: { main: '#d97706', container: '#fef08a', onContainer: '#080808' },
        darkColors: { main: '#FEC502', container: '#713f12', onContainer: '#fefce8' },
      },
      scadenza: {
        colorName: 'scadenza',
        lightColors: { main: '#DA2222', container: '#fee2e2', onContainer: '#080808' },
        darkColors: { main: '#f87171', container: '#7f1d1d', onContainer: '#fef2f2' },
      },
    },
    callbacks: {
      onEventClick(calEv) {
        const found = eventsMap.get(String(calEv.id));
        if (found) setSelectedEvent(found);
      },
    },
  });

  useEffect(() => {
    if (!calendar) return;
    calendar.events.set(mapToScheduleX(events));
  }, [calendar, events]);

  useEffect(() => {
    if (!calendar) return;
    calendar.setTheme(isDark ? 'dark' : 'light');
  }, [calendar, isDark]);

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await createCalendarEvent({
      id: uid('evt'),
      title: form.title.trim(),
      start: `${form.date} ${form.startTime}`,
      end: `${form.date} ${form.endTime}`,
      category: form.category,
      location: form.location.trim(),
      description: form.description.trim(),
      paperRef: form.paperRef.trim() || undefined,
    });
    setForm({
      title: '',
      date: todayIso,
      startTime: '10:00',
      endTime: '12:00',
      category: 'lezione',
      location: '',
      description: '',
      paperRef: '',
    });
    setShowModal(false);
  };

  const handleDelete = async (id: string) => {
    await deleteCalendarEvent(id);
    setSelectedEvent(null);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-8">
      <div className="flex flex-col items-start gap-3">
        <div>
          <h1 className="font-display text-2xl uppercase text-[var(--smemo-text)]">{copy.title}</h1>
          <p className="text-sm text-[var(--smemo-text-muted)]">{copy.subtitle}</p>
        </div>

        <SectionPrimaryCta
          label="Nuovo Evento"
          icon={CalendarPlus}
          onClick={() => setShowModal(true)}
          hiddenOnMobile={showModal || Boolean(selectedEvent)}
        />
      </div>

      {/* Legenda categorie contestuale al profilo */}
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(copy.categories) as CalendarCategory[]).map((cat) => (
          <span
            key={cat}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2.5 py-1 text-xs font-medium"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: copy.categories[cat].color }}
            />
            {copy.categories[cat].label}
          </span>
        ))}
      </div>

      {/* Calendario */}
      <div className="smemo-glass-card p-3">
        <ScheduleXCalendar calendarApp={calendar} />
      </div>

      {/* Lista rapida eventi con filtro rimando agenda cartacea */}
      <div className="smemo-glass-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
            Tutti gli impegni salvati ({displayedEvents.length})
          </h2>

          <div className="inline-flex items-center gap-1 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setPaperFilterOnly(false)}
              className={`smemo-spring-press rounded px-2.5 py-1 transition-colors ${
                !paperFilterOnly
                  ? 'bg-[#111111] text-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                  : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
              }`}
            >
              Tutti ({events.length})
            </button>
            <button
              type="button"
              onClick={() => setPaperFilterOnly(true)}
              className={`smemo-spring-press inline-flex items-center gap-1 rounded px-2.5 py-1 transition-colors ${
                paperFilterOnly
                  ? 'bg-[#E75792] text-white'
                  : 'text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]'
              }`}
            >
              <BookMarked className="h-3 w-3" />
              <span>Rimando cartaceo ({eventsWithPaperCount})</span>
            </button>
          </div>
        </div>

        {displayedEvents.length === 0 ? (
          <p className="font-hand py-4 text-center text-[16px] text-[var(--smemo-text-muted)]">
            {paperFilterOnly
              ? 'Nessun evento collegato ancora a una pagina della tua Smemo cartacea.'
              : 'Nessun impegno salvato. Tocca Nuovo Evento per iniziare.'}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayedEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => setSelectedEvent(ev)}
                className="smemo-spring-card flex cursor-pointer items-start justify-between gap-2 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/50 p-3 backdrop-blur-sm hover:border-[var(--smemo-ink)]/20 dark:bg-white/[0.04]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#080808]"
                      style={{ backgroundColor: copy.categories[ev.category].color }}
                    />
                    <span className="truncate text-sm font-extrabold">{ev.title}</span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--smemo-text-muted)]">
                    {ev.start} → {ev.end.split(' ')[1]}
                  </div>
                  {ev.location && (
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--smemo-text-muted)]">
                      <MapPin className="h-3 w-3" />
                      {ev.location}
                    </div>
                  )}
                  {ev.paperRef && (
                    <div className="mt-1.5 inline-flex max-w-full items-center gap-1 rounded border border-[#111111]/20 bg-[#FEC502]/35 px-2 py-0.5 text-[10px] font-bold text-[#111111] dark:border-[#FEC502]/40 dark:text-[#FEC502]">
                      <BookMarked className="h-3 w-3 shrink-0" />
                      <span className="truncate">{ev.paperRef}</span>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(ev.id);
                  }}
                  className="rounded p-1 text-[var(--smemo-text-muted)] hover:bg-[#DA2222]/10 hover:text-[#DA2222]"
                  title="Elimina evento"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modale Dettaglio Evento */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="smemo-glass-card-strong w-full max-w-md space-y-3 p-6"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className="inline-block rounded-md border border-[#080808] px-2.5 py-0.5 text-[11px] font-black text-[#080808]"
                  style={{ backgroundColor: copy.categories[selectedEvent.category].color }}
                >
                  {copy.categories[selectedEvent.category].label}
                </span>
                <h3 className="mt-2 text-lg font-extrabold">{selectedEvent.title}</h3>
              </div>
              <button type="button" onClick={() => setSelectedEvent(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm font-extrabold text-[#23B5D7]">
              {selectedEvent.start} — {selectedEvent.end}
            </p>
            {selectedEvent.location && (
              <p className="flex items-center gap-1.5 text-sm text-[var(--smemo-text-muted)]">
                <MapPin className="h-4 w-4" />
                {selectedEvent.location}
              </p>
            )}
            {selectedEvent.paperRef && (
              <div className="inline-flex items-center gap-2 rounded-md border border-[#111111] bg-[#FEC502] px-3 py-1.5 text-xs font-extrabold text-[#111111]">
                <BookMarked className="h-4 w-4 shrink-0" />
                <span>Pagina Smemo cartacea: {selectedEvent.paperRef}</span>
              </div>
            )}
            {selectedEvent.description && (
              <p className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-3 text-sm">
                {selectedEvent.description}
              </p>
            )}
            <EntityLinksBar
              entityType="calendarEvents"
              entityId={selectedEvent.id}
              onNavigate={(section, targetId) => {
                setSelectedEvent(null);
                onNavigate?.(section, targetId);
              }}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleDelete(selectedEvent.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DA2222] bg-[#DA2222] px-3.5 py-2 text-xs font-black uppercase text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Elimina
              </button>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="rounded-lg border border-[var(--smemo-border-strong)] px-3.5 py-2 text-xs font-extrabold uppercase"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale Nuovo Evento */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setShowModal(false)}
        >
          <form
            onSubmit={handleAddEvent}
            onClick={(e) => e.stopPropagation()}
            className="smemo-glass-card-strong w-full max-w-md space-y-4 p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg uppercase text-[var(--smemo-text)]">
                Nuovo Evento
              </h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <input
                required
                placeholder={copy.titlePlaceholder}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3.5 py-2 outline-none focus:border-[#23B5D7]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2"
                />
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as CalendarCategory })
                  }
                  className="rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2"
                >
                  {(Object.keys(copy.categories) as CalendarCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {copy.categories[cat].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-extrabold uppercase">
                  <span>Inizio</span>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-extrabold uppercase">
                  <span>Fine</span>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <input
                placeholder={copy.locationPlaceholder}
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3.5 py-2"
              />
              <label className="block space-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[#E75792]">
                  <BookMarked className="h-3 w-3" />
                  Pagina Smemo cartacea (opzionale)
                </span>
                <input
                  placeholder="es. Edizione 2027 · 10 marzo"
                  value={form.paperRef}
                  onChange={(e) => setForm({ ...form, paperRef: e.target.value })}
                  className="w-full rounded-lg border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3.5 py-2 outline-none focus:border-[#E75792]"
                />
              </label>
              <textarea
                rows={2}
                placeholder="Note aggiuntive..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3.5 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-[var(--smemo-border-strong)] px-4 py-2 text-xs font-extrabold uppercase"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="smemo-pop-btn bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#080808]"
              >
                Salva in Agenda
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
