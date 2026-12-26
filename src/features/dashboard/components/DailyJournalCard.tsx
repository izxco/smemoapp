import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookHeart,
  BookMarked,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { db, isActiveRecord } from '@/core/db/database';
import { deleteScannedPage } from '@/core/domain/workspaceService';
import type { JournalMood, ScannedPage } from '@/core/db/types';
import { cn } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { PageScannerModal } from '@/features/scanner/PageScannerModal';
import { ScanLightboxModal } from '@/features/scanner/ScanLightboxModal';
import {
  extractYearFromIsoDate,
} from '@/features/archive/archiveHelpers';
import {
  formatJournalChipDate,
  formatJournalDateHeading,
  shiftIsoDate,
  toLocalIsoDate,
} from '../journalDate';

const MOOD_OPTIONS: { id: JournalMood; emoji: string; label: string; dot: string }[] = [
  { id: 'great', emoji: '😊', label: 'Ottimo', dot: '#22C55E' },
  { id: 'energy', emoji: '⚡', label: 'Carico', dot: '#FEC502' },
  { id: 'calm', emoji: '😌', label: 'Sereno', dot: '#23B5D7' },
  { id: 'thoughtful', emoji: '🤔', label: 'Pensieri', dot: '#8B5CF6' },
  { id: 'stressed', emoji: '😤', label: 'Pieno', dot: '#E75792' },
  { id: 'tired', emoji: '😴', label: 'Stanco', dot: '#94A3B8' },
];

export const DailyJournalCard: React.FC = () => {
  const todayIso = useMemo(() => toLocalIsoDate(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  const allEntries =
    useLiveQuery(
      async () =>
        (await db.journalEntries.orderBy('date').reverse().toArray()).filter(isActiveRecord),
      []
    ) ?? [];

  const allScans =
    useLiveQuery(
      async () =>
        (await db.scannedPages.orderBy('createdAt').reverse().toArray()).filter(isActiveRecord),
      []
    ) ?? [];

  const dayScans = useMemo(
    () => allScans.filter((s) => s.date === selectedDate && !s.noteId),
    [allScans, selectedDate]
  );

  const [scannerOpen, setScannerOpen] = useState(false);
  const [lightboxScan, setLightboxScan] = useState<ScannedPage | null>(null);

  const handleDeleteScan = async (scanId: string) => {
    if (!window.confirm('Eliminare questa pagina scansionata?')) return;
    playSmemoSound('pop');
    await deleteScannedPage(scanId);
    setLightboxScan(null);
  };

  const savedEntry = useMemo(
    () => allEntries.find((entry) => entry.date === selectedDate) ?? null,
    [allEntries, selectedDate]
  );

  const [mood, setMood] = useState<JournalMood>('great');
  const [content, setContent] = useState('');
  const [highlight, setHighlight] = useState('');
  const [paperRef, setPaperRef] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const hydratedDateRef = useRef<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Carica il contenuto salvato quando cambia la data selezionata (o al primo caricamento DB)
  useEffect(() => {
    if (hydratedDateRef.current === selectedDate && savedEntry === null) return;
    setMood(savedEntry?.mood ?? 'great');
    setContent(savedEntry?.content ?? '');
    setHighlight(savedEntry?.highlight ?? '');
    setPaperRef(savedEntry?.paperRef ?? '');
    hydratedDateRef.current = selectedDate;
    setSaveState('idle');
  }, [selectedDate, savedEntry?.updatedAt, savedEntry?.date]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const persistDraft = async (next: {
    mood: JournalMood;
    content: string;
    highlight: string;
    paperRef: string;
  }) => {
    const hasContent =
      next.content.trim().length > 0 ||
      next.highlight.trim().length > 0 ||
      next.paperRef.trim().length > 0;

    if (!hasContent) {
      setSaveState('idle');
      return;
    }

    setSaveState('saving');
    await db.journalEntries.put({
      date: selectedDate,
      mood: next.mood,
      content: next.content,
      highlight: next.highlight,
      paperRef: next.paperRef.trim() || undefined,
      updatedAt: Date.now(),
    });
    setSaveState('saved');
  };

  const scheduleSave = (next: {
    mood: JournalMood;
    content: string;
    highlight: string;
    paperRef: string;
  }) => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setSaveState('saving');
    saveTimerRef.current = window.setTimeout(() => {
      void persistDraft(next);
    }, 450);
  };

  const handleChangeDate = (nextIso: string) => {
    if (!nextIso) return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    playSmemoSound('pop');
    hydratedDateRef.current = null;
    setSelectedDate(nextIso);
  };

  const handleMoodSelect = (nextMood: JournalMood) => {
    playSmemoSound('pop');
    setMood(nextMood);
    scheduleSave({ mood: nextMood, content, highlight, paperRef });
  };

  const handleDeleteEntry = async () => {
    if (!savedEntry) return;
    if (!window.confirm(`Vuoi cancellare la pagina di diario del ${formatJournalChipDate(selectedDate)}?`)) {
      return;
    }
    playSmemoSound('pop');
    await db.journalEntries.delete(selectedDate);
    setContent('');
    setHighlight('');
    setPaperRef('');
    setMood('great');
    setSaveState('idle');
  };

  const recentDates = allEntries.slice(0, 7);
  const isToday = selectedDate === todayIso;

  return (
    <section
      aria-label="Pagina giornaliera di journaling SMEMO"
      className="smemo-notebook-paper smemo-glass-card relative overflow-hidden p-4 sm:p-6"
    >
      {/* Linea di margine rosa da quaderno */}
      <div
        className="pointer-events-none absolute inset-y-0 left-6 hidden w-px bg-[var(--smemo-margin-line)] sm:block"
        aria-hidden="true"
      />

      {/* Discreto timbro mela sulla pagina di diario (lontano dal wordmark) */}
      <img
        src="./smemo-icon.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute right-3 bottom-3 h-14 w-14 object-contain opacity-[0.045] select-none dark:opacity-[0.07] dark:brightness-0 dark:invert"
      />

      <div className="relative z-10 space-y-4 sm:pl-4">
        {/* Intestazione + navigazione data */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#111111]/20 bg-[#E75792] text-white">
              <BookHeart className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg uppercase leading-tight text-[var(--smemo-text)]">
                Pagina del Giorno · Journaling
              </h2>
              <p className="text-xs text-[var(--smemo-text-muted)]">
                Sfoglia giorno per giorno e scrivi liberamente
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSmemoSound('pop');
                setScannerOpen(true);
              }}
              className="smemo-spring-press inline-flex items-center gap-1.5 rounded-md border border-[#111111] bg-[#23B5D7] px-2.5 py-1 text-xs font-bold text-[#111111] transition hover:opacity-90"
              title="Scansiona la pagina cartacea di questo giorno"
            >
              <ScanLine className="h-3.5 w-3.5" />
              <span>Scansiona</span>
            </button>
            {saveState === 'saved' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                <Check className="h-3 w-3" />
                Salvato
              </span>
            )}
            {saveState === 'saving' && (
              <span className="text-[10px] font-semibold text-[var(--smemo-text-muted)]">
                Salvataggio...
              </span>
            )}
            {savedEntry && (
              <button
                type="button"
                onClick={handleDeleteEntry}
                className="smemo-spring-press rounded-md border border-[var(--smemo-border)] p-1.5 text-[var(--smemo-text-muted)] hover:border-[#DA2222] hover:text-[#DA2222]"
                title="Cancella questa pagina"
                aria-label="Cancella pagina di diario"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Barra selettore data giorno per giorno */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/45 p-2.5 backdrop-blur-sm dark:bg-white/[0.04]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleChangeDate(shiftIsoDate(selectedDate, -1))}
              aria-label="Giorno precedente"
              className="smemo-spring-press flex h-8 w-8 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] hover:border-[var(--smemo-ink)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="px-2">
              <div className="font-display text-sm uppercase leading-tight text-[var(--smemo-text)] sm:text-base">
                {formatJournalDateHeading(selectedDate)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleChangeDate(shiftIsoDate(selectedDate, 1))}
              aria-label="Giorno successivo"
              className="smemo-spring-press flex h-8 w-8 items-center justify-center rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] hover:border-[var(--smemo-ink)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {!isToday && (
              <button
                type="button"
                onClick={() => handleChangeDate(todayIso)}
                className="smemo-spring-press rounded-md border border-[#111111] bg-[#FEC502] px-2.5 py-1 text-[11px] font-bold uppercase text-[#111111]"
              >
                Oggi
              </button>
            )}
            <label className="relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2.5 text-[11px] font-semibold text-[var(--smemo-text-muted)] hover:border-[var(--smemo-ink)]">
              <CalendarDays className="h-3.5 w-3.5 text-[#23B5D7]" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleChangeDate(e.target.value)}
                aria-label="Scegli data diario"
                className="cursor-pointer bg-transparent text-[11px] font-semibold text-[var(--smemo-text)] outline-none"
              />
            </label>
          </div>
        </div>

        {/* Scelta umore della giornata */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="shrink-0 pr-1 text-[10px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
            Come va:
          </span>
          {MOOD_OPTIONS.map((m) => {
            const active = mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleMoodSelect(m.id)}
                className={cn(
                  'smemo-spring-press inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                  active
                    ? 'border-[#111111] bg-[#FEC502] text-[#111111]'
                    : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)] hover:border-[var(--smemo-ink)] hover:text-[var(--smemo-text)]'
                )}
              >
                <span>{m.emoji}</span>
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Area libera di scrittura su quadretti */}
        <textarea
          rows={4}
          value={content}
          onChange={(e) => {
            const val = e.target.value;
            setContent(val);
            scheduleSave({ mood, content: val, highlight, paperRef });
          }}
          placeholder="Scrivi liberamente com'è andata oggi, cosa ti passa per la testa o un pensiero da ricordare..."
          className="font-hand w-full resize-y rounded-lg border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)]/85 p-3.5 text-[18px] leading-relaxed text-[var(--smemo-text)] outline-none focus:border-[#E75792]"
        />

        {/* Campi rapidi: Cosa porto via da oggi + Rimando pagina Smemo cartacea */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          <input
            type="text"
            value={highlight}
            onChange={(e) => {
              const val = e.target.value;
              setHighlight(val);
              scheduleSave({ mood, content, highlight: val, paperRef });
            }}
            placeholder="Momento o nota chiave di oggi..."
            className="w-full rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-xs font-medium outline-none focus:border-[#FEC502]"
          />
          <div className="relative">
            <BookMarked className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#E75792]" />
            <input
              type="text"
              value={paperRef}
              onChange={(e) => {
                const val = e.target.value;
                setPaperRef(val);
                scheduleSave({ mood, content, highlight, paperRef: val });
              }}
              placeholder="Pagina Smemo cartacea (es. Ed. 2027 · 19 dic)"
              className="w-full rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] py-2 pr-3 pl-8 text-xs font-medium outline-none focus:border-[#23B5D7]"
            />
          </div>
        </div>

        {/* Miniature scansioni collegate a questo giorno */}
        {dayScans.length > 0 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Scansioni ({dayScans.length}):
            </span>
            {dayScans.map((scan) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => {
                  playSmemoSound('pop');
                  setLightboxScan(scan);
                }}
                className="smemo-spring-press relative h-14 w-11 shrink-0 overflow-hidden rounded border border-[var(--smemo-border-strong)] bg-white shadow-2xs hover:border-[#FEC502]"
                title={scan.title}
              >
                <img
                  src={scan.dataUrl}
                  alt={scan.title}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="smemo-spring-press flex h-14 w-11 shrink-0 items-center justify-center rounded border border-dashed border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)] hover:border-[#23B5D7] hover:text-[#23B5D7]"
              title="Scansiona un'altra pagina per questo giorno"
              aria-label="Aggiungi scansione giornaliera"
            >
              <ScanLine className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Strip rapida delle pagine già scritte */}
        {recentDates.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--smemo-border-subtle)] pt-3">
            <span className="pr-1 text-[10px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Pagine scritte:
            </span>
            {recentDates.map((entry) => {
              const moodMeta = MOOD_OPTIONS.find((m) => m.id === entry.mood) ?? MOOD_OPTIONS[0];
              const isSelected = entry.date === selectedDate;
              return (
                <button
                  key={entry.date}
                  type="button"
                  onClick={() => handleChangeDate(entry.date)}
                  className={cn(
                    'smemo-spring-press inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors',
                    isSelected
                      ? 'border-[#111111] bg-[#111111] text-[#FEC502] dark:border-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                      : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text)] hover:border-[var(--smemo-ink)]'
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: moodMeta.dot }}
                  />
                  <span>{formatJournalChipDate(entry.date)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <PageScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        defaultDate={selectedDate}
        defaultEditionYear={extractYearFromIsoDate(selectedDate) ?? 2027}
        defaultTitle={`Diario · ${formatJournalChipDate(selectedDate)}`}
        defaultPaperRef={paperRef}
      />

      <ScanLightboxModal
        scan={lightboxScan}
        onClose={() => setLightboxScan(null)}
        onDelete={handleDeleteScan}
      />
    </section>
  );
};
