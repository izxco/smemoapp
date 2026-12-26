import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  BookHeart,
  BookMarked,
  Calendar,
  Check,
  FileText,
  Library,
  ScanLine,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { db, isActiveRecord, setSetting } from '@/core/db/database';
import { deleteScannedPage, softDeleteEntity, upsertEdition } from '@/core/domain/workspaceService';
import type {
  EditionStatus,
  ScannedPage,
  SmemoEdition,
} from '@/core/db/types';
import type { SectionId } from '@/shared/types/navigation';
import { cn } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { PageScannerModal } from '@/features/scanner/PageScannerModal';
import { ScanLightboxModal } from '@/features/scanner/ScanLightboxModal';
import { BrandedContentStrip } from '@/shared/components/common/BrandedContentStrip';
import { SectionPrimaryCta } from '@/shared/components/common/SectionPrimaryCta';
import {
  ScallopedBadge,
  SelectionBoxFrame,
} from '@/shared/components/brand/SmemoStickers';
import { formatJournalChipDate } from '@/features/dashboard/journalDate';
import {
  EDITION_COVER_STYLES,
  collectEditionContent,
  getDefaultEditions,
} from './archiveHelpers';

interface ArchiveModuleProps {
  onNavigate: (section: SectionId, targetId?: string) => void;
  hideBranded?: boolean;
}

const STATUS_LABELS: Record<EditionStatus, { label: string; cls: string }> = {
  active: { label: 'Attiva', cls: 'bg-[#FEC502] text-[#111111] border-[#111111]' },
  archived: {
    label: 'Archiviata',
    cls: 'bg-[#23B5D7]/20 text-[#0e7490] border-[#23B5D7]/50 dark:text-[#6AD9F9]',
  },
  upcoming: {
    label: 'In arrivo',
    cls: 'bg-[#E75792]/18 text-[#be185d] border-[#E75792]/50 dark:text-[#FF66B8]',
  },
};

type ContentTab = 'scans' | 'journal' | 'notes' | 'events' | 'paperRefs';

export const SmemoArchiveModule: React.FC<ArchiveModuleProps> = ({
  onNavigate,
  hideBranded = false,
}) => {
  const dbEditions = useLiveQuery(
    async () => (await db.editions.orderBy('year').toArray()).filter(isActiveRecord),
    []
  );
  const journalEntries =
    useLiveQuery(async () => (await db.journalEntries.toArray()).filter(isActiveRecord), []) ?? [];
  const notes =
    useLiveQuery(async () => (await db.notes.toArray()).filter(isActiveRecord), []) ?? [];
  const calendarEvents =
    useLiveQuery(async () => (await db.calendarEvents.toArray()).filter(isActiveRecord), []) ?? [];
  const whiteboards =
    useLiveQuery(async () => (await db.whiteboards.toArray()).filter(isActiveRecord), []) ?? [];
  const scannedPages =
    useLiveQuery(async () => (await db.scannedPages.toArray()).filter(isActiveRecord), []) ?? [];
  const settings = useLiveQuery(() => db.settings.toArray(), []) ?? [];

  const editions = useMemo(
    () => (dbEditions && dbEditions.length > 0 ? dbEditions : getDefaultEditions()),
    [dbEditions]
  );

  const activeEditionYear =
    Number(settings.find((s) => s.key === 'activeEditionYear')?.value) || 2027;

  const [selectedYear, setSelectedYear] = useState<number>(activeEditionYear);
  const [contentTab, setContentTab] = useState<ContentTab>('scans');
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lightboxScan, setLightboxScan] = useState<ScannedPage | null>(null);

  // Auto-save ricordi dell'anno
  const [memoriesDraft, setMemoriesDraft] = useState('');
  const [memoriesSaveState, setMemoriesSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimerRef = useRef<number | null>(null);

  // Scansiona copertina fisica della tua Smemo (anni 1979–2027, niente creazioni inventate)
  const [coverYear, setCoverYear] = useState('2019');
  const [coverDataUrl, setCoverDataUrl] = useState<string | null>(null);
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const selectedEdition: SmemoEdition =
    editions.find((e) => e.year === selectedYear) ??
    editions.find((e) => e.year === activeEditionYear) ??
    editions[0];

  useEffect(() => {
    if (!editions.some((e) => e.year === selectedYear) && editions[0]) {
      setSelectedYear(editions[0].year);
    }
  }, [editions, selectedYear]);

  useEffect(() => {
    setMemoriesDraft(selectedEdition?.memoriesNote ?? '');
    setMemoriesSaveState('idle');
  }, [selectedEdition?.year]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const editionCountsMap = useMemo(() => {
    const map = new Map<number, ReturnType<typeof collectEditionContent>>();
    for (const ed of editions) {
      map.set(
        ed.year,
        collectEditionContent(ed.year, {
          journalEntries,
          notes,
          calendarEvents,
          whiteboards,
          scannedPages,
        })
      );
    }
    return map;
  }, [editions, journalEntries, notes, calendarEvents, whiteboards, scannedPages]);

  const selectedContent = editionCountsMap.get(selectedEdition.year) ?? {
    journal: [],
    notes: [],
    events: [],
    whiteboards: [],
    scannedPages: [],
    paperRefs: [],
  };

  const handleDeleteScan = async (scanId: string) => {
    if (!window.confirm('Eliminare questa pagina scansionata?')) return;
    playSmemoSound('pop');
    await deleteScannedPage(scanId);
    setLightboxScan(null);
  };

  const handleSelectEdition = (year: number) => {
    playSmemoSound('pop');
    setSelectedYear(year);
  };

  const handleSetActiveEdition = async (year: number) => {
    playSmemoSound('success');
    await setSetting('activeEditionYear', String(year));
    await Promise.all(
      editions.map((ed) => {
        const nextStatus: EditionStatus =
          ed.year === year ? 'active' : ed.year < year ? 'archived' : 'upcoming';
        return upsertEdition({ ...ed, status: nextStatus, updatedAt: Date.now() });
      })
    );
  };

  const handleMemoriesChange = (value: string) => {
    setMemoriesDraft(value);
    setMemoriesSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    const target = selectedEdition;
    saveTimerRef.current = window.setTimeout(async () => {
      await upsertEdition({
        ...target,
        memoriesNote: value,
        updatedAt: Date.now(),
      });
      setMemoriesSaveState('saved');
    }, 450);
  };

  const handleCoverFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCoverError(null);
    setCoverBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Impossibile leggere il file selezionato.'));
        reader.readAsDataURL(file);
      });
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Immagine non valida.'));
        el.src = dataUrl;
      });
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas non disponibile.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setCoverDataUrl(canvas.toDataURL('image/jpeg', 0.82));
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'Errore caricamento foto copertina.');
    } finally {
      setCoverBusy(false);
    }
  };

  const handleSaveScannedCover = async (e: React.FormEvent) => {
    e.preventDefault();
    const yr = Math.round(Number(coverYear));
    if (!Number.isFinite(yr) || yr < 1979 || yr > 2027) {
      setCoverError('Inserisci un anno valido della tua Smemo (1979–2027).');
      return;
    }
    if (!coverDataUrl) {
      setCoverError('Scansiona o seleziona prima la foto della copertina reale.');
      return;
    }

    const existing = editions.find((ed) => ed.year === yr);
    const edition: SmemoEdition = existing
      ? {
          ...existing,
          coverImageUrl: coverDataUrl,
          updatedAt: Date.now(),
        }
      : {
          year: yr,
          title: `Smemo ${String(yr).slice(-2)}`,
          tagline: `Copertina scansionata della tua edizione ${yr}.`,
          coverStyle: 'classic',
          coverImageUrl: coverDataUrl,
          themeColor: '#FEC502',
          status: yr === activeEditionYear ? 'active' : 'archived',
          memoriesNote: '',
          updatedAt: Date.now(),
        };

    playSmemoSound('success');
    await upsertEdition(edition);
    setSelectedYear(yr);
    setCoverDataUrl(null);
    setCoverError(null);
    setShowCoverModal(false);
  };

  const handleDeleteScannedEdition = async (year: number) => {
    if (year >= 2020) return; // Le edizioni ufficiali 2020–2027 restano statiche
    if (!window.confirm(`Rimuovere la tua Smemo ${year} scansionata dall'archivio?`)) {
      return;
    }
    playSmemoSound('pop');
    await softDeleteEntity('editions', String(year));
  };

  const styleMeta = EDITION_COVER_STYLES[selectedEdition.coverStyle] ?? EDITION_COVER_STYLES['all-black'];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col items-start gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#111111]/15 bg-[#FEC502] text-[#111111]">
            <Library className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-2xl uppercase leading-tight text-[var(--smemo-text)]">
              Le mie Smemo · Archivio
            </h1>
            <p className="text-sm text-[var(--smemo-text-muted)]">
              Colleziona e sfoglia ogni edizione annuale (2020–2027) come sullo scaffale di casa.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SectionPrimaryCta
            label="Scansiona la mia Smemo"
            icon={ScanLine}
            onClick={() => {
              setCoverError(null);
              setCoverDataUrl(null);
              setShowCoverModal(true);
            }}
            hiddenOnMobile={showCoverModal || scannerOpen}
          />
          <button
            type="button"
            onClick={() => {
              playSmemoSound('pop');
              setScannerOpen(true);
            }}
            className="smemo-spring-press inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#111111]/20 bg-[#23B5D7] px-4 py-2 text-xs font-bold uppercase text-[#111111]"
          >
            <ScanLine className="h-4 w-4" />
            Scansiona pagina
          </button>
        </div>
      </div>

      {/* Scaffale Edizioni Annuali */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm uppercase tracking-wider text-[var(--smemo-text-muted)]">
            La tua collezione ({editions.length} {editions.length === 1 ? 'edizione' : 'edizioni'})
          </h2>
          <span className="text-[11px] font-semibold text-[var(--smemo-text-muted)]">
            Edizione attiva: <strong className="text-[var(--smemo-text)]">{activeEditionYear}</strong>
          </span>
        </div>

        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-3 pt-1">
          {editions.map((ed) => {
            const meta = EDITION_COVER_STYLES[ed.coverStyle] ?? EDITION_COVER_STYLES['all-black'];
            const isSelected = ed.year === selectedEdition.year;
            const edContent = editionCountsMap.get(ed.year);
            const totalItems =
              (edContent?.scannedPages.length ?? 0) +
              (edContent?.journal.length ?? 0) +
              (edContent?.notes.length ?? 0) +
              (edContent?.events.length ?? 0) +
              (edContent?.whiteboards.length ?? 0);
            const statusMeta = STATUS_LABELS[ed.status];

            return (
              <button
                key={ed.year}
                type="button"
                onClick={() => handleSelectEdition(ed.year)}
                className={cn(
                  'smemo-glass-card smemo-spring-card group relative flex w-[170px] shrink-0 flex-col p-3 text-left sm:w-[190px]',
                  isSelected
                    ? 'ring-2 ring-[#FEC502]'
                    : 'hover:border-[var(--smemo-ink)]/25'
                )}
              >
                {/* Copertina 3D in miniatura con costina */}
                <div
                  className={cn(
                    'relative aspect-[3/4] w-full overflow-hidden rounded-md border border-[#111111]/30 shadow-[3px_3px_0px_rgba(17,17,17,0.18)]',
                    meta.bgClass
                  )}
                >
                  {/* Costina laterale sinistra */}
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 z-10 w-2.5 border-r border-black/20"
                    style={{ backgroundColor: meta.spineColor }}
                    aria-hidden="true"
                  />

                  {ed.coverImageUrl ? (
                    <img
                      src={ed.coverImageUrl}
                      alt={ed.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col justify-between p-4 pl-5">
                      <span
                        className={cn(
                          'font-display text-4xl leading-none tracking-tight',
                          meta.textClass
                        )}
                      >
                        {String(ed.year).slice(-2)}
                      </span>
                      <div className="space-y-1">
                        <div className={cn('font-display text-sm uppercase leading-tight', meta.textClass)}>
                          SMEMO
                        </div>
                        <div className={cn('text-[10px] font-semibold opacity-80', meta.textClass)}>
                          {ed.year}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Bollo contatore elementi reali di quell'anno */}
                  <div className="absolute top-2 right-2 z-20">
                    <ScallopedBadge
                      size="sm"
                      variant={ed.year === activeEditionYear ? 'yellow' : totalItems > 0 ? 'cyan' : 'ink'}
                      value={String(totalItems)}
                      tilt="right"
                    />
                  </div>
                </div>

                <div className="mt-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-base uppercase leading-none text-[var(--smemo-text)]">
                      {ed.year}
                    </span>
                    <span
                      className={cn(
                        'rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase leading-none',
                        statusMeta.cls
                      )}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <p className="truncate text-[11px] font-semibold text-[var(--smemo-text-muted)]">
                    {ed.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Dettaglio / Sfoglia Edizione Selezionata */}
      <section className="smemo-notebook-paper smemo-glass-card relative overflow-hidden p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Colonna sinistra: copertina + azioni */}
          <div className="space-y-4">
            <SelectionBoxFrame
              active
              badgeText={`Edizione ${selectedEdition.year}`}
              className="mx-auto max-w-[210px] rounded-md p-1.5 lg:mx-0"
            >
              <div
                className={cn(
                  'relative aspect-[3/4] w-full overflow-hidden rounded border border-[#111111]/30',
                  styleMeta.bgClass
                )}
              >
                {selectedEdition.coverImageUrl ? (
                  <img
                    src={selectedEdition.coverImageUrl}
                    alt={selectedEdition.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col justify-between p-5">
                    <span className={cn('font-display text-6xl leading-none', styleMeta.textClass)}>
                      {String(selectedEdition.year).slice(-2)}
                    </span>
                    <div>
                      <div className={cn('font-display text-xl uppercase', styleMeta.textClass)}>
                        SMEMO {selectedEdition.year}
                      </div>
                      <p className={cn('mt-1 text-xs opacity-85', styleMeta.textClass)}>
                        {selectedEdition.tagline}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </SelectionBoxFrame>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase',
                    STATUS_LABELS[selectedEdition.status].cls
                  )}
                >
                  {STATUS_LABELS[selectedEdition.status].label}
                </span>
                {selectedEdition.year === activeEditionYear && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#926900] dark:text-[#FEC502]">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    In uso oggi
                  </span>
                )}
              </div>

              <h3 className="font-display text-xl uppercase text-[var(--smemo-text)]">
                {selectedEdition.title}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--smemo-text-muted)]">
                {selectedEdition.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {selectedEdition.year !== activeEditionYear && (
                  <button
                    type="button"
                    onClick={() => handleSetActiveEdition(selectedEdition.year)}
                    className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-3.5 py-2 text-xs font-black uppercase text-[#111111]"
                  >
                    <Star className="h-3.5 w-3.5" />
                    Imposta attiva
                  </button>
                )}
                {selectedEdition.year < 2020 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteScannedEdition(selectedEdition.year)}
                    className="smemo-spring-press inline-flex items-center gap-1 rounded-md border border-[var(--smemo-border)] px-3 py-2 text-xs font-semibold text-[var(--smemo-text-muted)] hover:border-[#DA2222] hover:text-[#DA2222]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Rimuovi
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Colonna destra: metriche anno, dediche e contenuti sfogliabili */}
          <div className="min-w-0 space-y-5 lg:col-span-2">
            {/* 4 mini KPI anno */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="smemo-glass-card smemo-glass-tint-pink group p-3 text-center">
                <ScallopedBadge variant="pink" size="sm" value={String(selectedContent.journal.length)} />
                <div className="mt-1.5 text-[11px] font-bold uppercase text-[var(--smemo-text-muted)]">
                  Pagine Diario
                </div>
              </div>
              <div className="smemo-glass-card smemo-glass-tint-cyan group p-3 text-center">
                <ScallopedBadge variant="cyan" size="sm" value={String(selectedContent.notes.length)} />
                <div className="mt-1.5 text-[11px] font-bold uppercase text-[var(--smemo-text-muted)]">
                  Note
                </div>
              </div>
              <div className="smemo-glass-card smemo-glass-tint-yellow group p-3 text-center">
                <ScallopedBadge variant="yellow" size="sm" value={String(selectedContent.events.length)} />
                <div className="mt-1.5 text-[11px] font-bold uppercase text-[var(--smemo-text-muted)]">
                  Impegni
                </div>
              </div>
              <div className="smemo-glass-card smemo-glass-tint-ink group p-3 text-center">
                <ScallopedBadge variant="ink" size="sm" value={String(selectedContent.paperRefs.length)} />
                <div className="mt-1.5 text-[11px] font-bold uppercase text-[var(--smemo-text-muted)]">
                  Rimandi Carta
                </div>
              </div>
            </div>

            {/* Ultima pagina: Ricordi & Dediche dell'anno */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
                  <Sparkles className="h-3.5 w-3.5 text-[#E75792]" />
                  Ricordi & Dediche · {selectedEdition.year}
                </label>
                {memoriesSaveState === 'saved' && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3 w-3" />
                    Salvato
                  </span>
                )}
              </div>
              <textarea
                rows={3}
                value={memoriesDraft}
                onChange={(e) => handleMemoriesChange(e.target.value)}
                placeholder={`Scrivi qui una dedica, il riassunto o i momenti migliori della tua Smemo ${selectedEdition.year}...`}
                className="font-hand w-full resize-y rounded-lg border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] p-3 text-[17px] leading-snug text-[var(--smemo-text)] outline-none focus:border-[#FEC502]"
              />
            </div>

            {/* Contenuti collegati a questo anno */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                {(
                  [
                    ['scans', 'Scansioni', selectedContent.scannedPages.length, ScanLine],
                    ['journal', 'Diario', selectedContent.journal.length, BookHeart],
                    ['notes', 'Note', selectedContent.notes.length, FileText],
                    ['events', 'Agenda', selectedContent.events.length, Calendar],
                    ['paperRefs', 'Rimandi carta', selectedContent.paperRefs.length, BookMarked],
                  ] as const
                ).map(([key, label, count, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      playSmemoSound('pop');
                      setContentTab(key);
                    }}
                    className={cn(
                      'smemo-spring-press inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                      contentTab === key
                        ? 'border-[#111111] bg-[#111111] text-[#FEC502] dark:border-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                        : 'border-[var(--smemo-border)] bg-[var(--smemo-bg)] text-[var(--smemo-text-muted)] hover:border-[var(--smemo-ink)]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                    <span className="opacity-75">({count})</span>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/40 p-3 backdrop-blur-sm dark:bg-white/[0.04]">
                {contentTab === 'scans' &&
                  (selectedContent.scannedPages.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-5 text-center">
                      <p className="font-hand text-[16px] text-[var(--smemo-text-muted)]">
                        Nessuna pagina cartacea scansionata per la Smemo {selectedEdition.year}.
                      </p>
                      <button
                        type="button"
                        onClick={() => setScannerOpen(true)}
                        className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-3.5 py-2 text-xs font-black uppercase text-[#111111]"
                      >
                        <ScanLine className="h-3.5 w-3.5" />
                        Scansiona ora
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                      {selectedContent.scannedPages.map((scan) => (
                        <button
                          key={scan.id}
                          type="button"
                          onClick={() => {
                            playSmemoSound('pop');
                            setLightboxScan(scan);
                          }}
                          className="smemo-spring-card group overflow-hidden rounded-2xl border border-[var(--smemo-glass-border)] bg-white/60 text-left backdrop-blur-sm dark:bg-white/[0.06]"
                        >
                          <div className="aspect-[3/4] w-full overflow-hidden bg-white">
                            <img
                              src={scan.dataUrl}
                              alt={scan.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <div className="p-2">
                            <div className="truncate text-[11px] font-bold text-[var(--smemo-text)]">
                              {scan.title}
                            </div>
                            <div className="truncate text-[10px] text-[var(--smemo-text-muted)]">
                              {scan.paperRef || scan.date}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ))}

                {contentTab === 'journal' &&
                  (selectedContent.journal.length === 0 ? (
                    <p className="font-hand py-4 text-center text-[16px] text-[var(--smemo-text-muted)]">
                      Nessuna pagina di diario salvata nel {selectedEdition.year}.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedContent.journal.slice(0, 6).map((j) => (
                        <button
                          key={j.date}
                          type="button"
                          onClick={() => onNavigate('oggi')}
                          className="smemo-spring-card flex w-full items-start justify-between gap-2 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/55 p-3 text-left backdrop-blur-sm dark:bg-white/[0.05]"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#E75792]">
                              {formatJournalChipDate(j.date)} {selectedEdition.year}
                              {j.highlight ? ` · ${j.highlight}` : ''}
                            </div>
                            <p className="font-hand mt-0.5 line-clamp-2 text-[15px] text-[var(--smemo-text)]">
                              {j.content || 'Nota breve salvata'}
                            </p>
                          </div>
                          <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--smemo-text-muted)]" />
                        </button>
                      ))}
                    </div>
                  ))}

                {contentTab === 'notes' &&
                  (selectedContent.notes.length === 0 ? (
                    <p className="font-hand py-4 text-center text-[16px] text-[var(--smemo-text-muted)]">
                      Nessuna nota creata o aggiornata nel {selectedEdition.year}.
                    </p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {selectedContent.notes.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => onNavigate('appunti', n.id)}
                          className="smemo-spring-card flex items-start gap-2.5 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/55 p-3 text-left backdrop-blur-sm dark:bg-white/[0.05]"
                        >
                          <span className="text-lg">{n.emoji}</span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-extrabold">{n.title}</div>
                            <div className="text-[10px] font-semibold text-[#23B5D7]">{n.course}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  ))}

                {contentTab === 'events' &&
                  (selectedContent.events.length === 0 ? (
                    <p className="font-hand py-4 text-center text-[16px] text-[var(--smemo-text-muted)]">
                      Nessun impegno in calendario per il {selectedEdition.year}.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedContent.events.slice(0, 6).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onNavigate('calendario')}
                          className="smemo-spring-card flex w-full items-center justify-between gap-2 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/55 p-3 text-left backdrop-blur-sm dark:bg-white/[0.05]"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold">{ev.title}</div>
                            <div className="text-[11px] text-[var(--smemo-text-muted)]">
                              {ev.start}
                            </div>
                          </div>
                          {ev.paperRef && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#111111]/20 bg-[#FEC502]/40 px-2 py-0.5 text-[10px] font-bold text-[#111111]">
                              <BookMarked className="h-3 w-3" />
                              {ev.paperRef}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  ))}

                {contentTab === 'paperRefs' &&
                  (selectedContent.paperRefs.length === 0 ? (
                    <p className="font-hand py-4 text-center text-[16px] text-[var(--smemo-text-muted)]">
                      Nessun rimando alla Smemo cartacea per il {selectedEdition.year}.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedContent.paperRefs.map((ref) => (
                        <button
                          key={ref.id}
                          type="button"
                          onClick={() => onNavigate(ref.kind === 'event' ? 'calendario' : 'oggi')}
                          className="smemo-spring-card flex w-full items-center justify-between gap-2 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/55 p-3 text-left backdrop-blur-sm dark:bg-white/[0.05]"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold">{ref.title}</div>
                            <div className="text-[11px] text-[var(--smemo-text-muted)]">
                              {ref.date} · {ref.kind === 'event' ? 'Agenda' : 'Diario'}
                            </div>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#111111] bg-[#FEC502] px-2 py-0.5 text-[10px] font-bold text-[#111111]">
                            <BookMarked className="h-3 w-3" />
                            {ref.paperRef}
                          </span>
                        </button>
                      ))}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {!hideBranded && (
        <BrandedContentStrip
          placement="archive"
          title="Scopri le nuove edizioni & collezioni"
          compact
        />
      )}

      {/* Modale Scansiona Copertina Fisica della tua Smemo */}
      {showCoverModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setShowCoverModal(false)}
        >
          <form
            onSubmit={handleSaveScannedCover}
            onClick={(e) => e.stopPropagation()}
            className="smemo-glass-card-strong w-full max-w-md space-y-4 p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg uppercase text-[var(--smemo-text)]">
                Scansiona la tua Smemo
              </h3>
              <button
                type="button"
                onClick={() => setShowCoverModal(false)}
                aria-label="Chiudi"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[var(--smemo-text-muted)]">
              Le edizioni ufficiali 2020–2027 sono fisse. Se hai avuto una Smemo storica
              (1979–2027), scegli l’anno e fotografa la sua copertina reale per aggiungerla al tuo
              scaffale personale.
            </p>

            <div className="space-y-3 text-sm">
              <label className="block space-y-1 text-xs font-bold uppercase">
                <span>Anno della tua Smemo</span>
                <input
                  required
                  type="number"
                  min={1979}
                  max={2027}
                  value={coverYear}
                  onChange={(e) => setCoverYear(e.target.value)}
                  className="w-full rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-sm"
                />
              </label>

              <div className="space-y-2">
                <span className="text-xs font-bold uppercase">Foto copertina reale</span>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => void handleCoverFilePicked(e)}
                />

                {coverDataUrl ? (
                  <div className="flex items-center gap-3 rounded-xl border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-3">
                    <img
                      src={coverDataUrl}
                      alt="Anteprima copertina scansionata"
                      className="h-24 w-18 rounded border border-black/20 object-cover"
                    />
                    <div className="flex flex-1 flex-col gap-2">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        Copertina acquisita
                      </span>
                      <button
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        className="rounded-md border border-[var(--smemo-border-strong)] px-3 py-1.5 text-xs font-bold uppercase"
                      >
                        Cambia foto
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={coverBusy}
                    onClick={() => coverInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-4 py-6 text-xs font-bold uppercase text-[var(--smemo-text)] hover:border-[#FEC502]"
                  >
                    <ScanLine className="h-5 w-5 text-[#23B5D7]" />
                    <span>{coverBusy ? 'Elaboro immagine...' : 'Scatta o carica copertina'}</span>
                  </button>
                )}
              </div>

              {coverError && (
                <p className="rounded-md border border-[#DA2222]/40 bg-[#DA2222]/10 px-3 py-1.5 text-xs font-semibold text-[#DA2222]">
                  {coverError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCoverModal(false)}
                className="rounded-md border border-[var(--smemo-border-strong)] px-4 py-2 text-xs font-bold uppercase"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={coverBusy || !coverDataUrl}
                className="smemo-pop-btn bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#111111] disabled:opacity-50"
              >
                Salva in Archivio
              </button>
            </div>
          </form>
        </div>
      )}

      <PageScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        defaultEditionYear={selectedEdition.year}
        defaultPaperRef={`Edizione ${selectedEdition.year}`}
      />

      <ScanLightboxModal
        scan={lightboxScan}
        onClose={() => setLightboxScan(null)}
        onDelete={handleDeleteScan}
      />
    </div>
  );
};
