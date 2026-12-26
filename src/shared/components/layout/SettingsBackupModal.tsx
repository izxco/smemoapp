import React, { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CheckCircle2,
  Cloud,
  Database,
  Download,
  FileArchive,
  HardDrive,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  db,
  exportWorkspaceBackup,
  importWorkspaceBackup,
  isActiveRecord,
  setSetting,
} from '@/core/db/database';
import { exportNotesMarkdownZip } from '@/core/domain/portableExport';
import {
  getSyncConfig,
  getSyncStatusSnapshot,
  resetSyncCursor,
  runSyncCycle,
  saveSyncConfig,
} from '@/core/sync/syncEngine';
import { clearWorkspaceData } from '@/core/db/seed';
import type { SmemoBackupPayload } from '@/core/db/types';
import type { ProfilePreset, StudentLevel } from '@/shared/data/profiles';
import type { PlanTier } from '@/shared/data/plans';
import { SmemoWordmark } from '@/shared/components/brand/BrandAssets';
import { downloadBinaryFile, downloadTextFile } from '@/core/platform/fileDownload';

interface SettingsBackupModalProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  degreeTargetCfu: number;
  profile: ProfilePreset;
  studentLevel: StudentLevel;
  plan: PlanTier;
  onOpenPlanModal: () => void;
  onOpenCustomize: () => void;
}

const SMEMO_MODULES_LIST = [
  { name: 'Smemo Note', role: 'Editor appunti a blocchi e documenti' },
  { name: 'Smemo Lavagna', role: 'Lavagna e schizzi a mano libera' },
  { name: 'Smemo Bacheca', role: 'Organizzazione progetti, attività o esami drag & drop' },
  { name: 'Smemo Libretto', role: 'Tabella voti, media e grafici andamento' },
  { name: 'Smemo Calendario', role: 'Agenda impegni, lezioni e scadenze' },
  { name: 'Smemo Timer', role: 'Focus Pomodoro dedicato con pause guidate' },
  { name: 'Smemo Ripasso', role: 'Schede di studio a ripetizione spaziata' },
  { name: 'Smemo Archivio', role: 'Collezione multi-anno (2020–2027) sfogliabile' },
  { name: 'Smemo Shop', role: 'Store ufficiale smemoranda.it integrato in app' },
  { name: 'Smemo Cerca', role: 'Ricerca istantanea Ctrl+K offline' },
  { name: 'Smemo Archiviazione', role: 'Database locale offline e backup .smemo.json' },
];

export const SettingsBackupModal: React.FC<SettingsBackupModalProps> = ({
  open,
  onClose,
  studentName,
  degreeTargetCfu,
  profile,
  studentLevel,
  plan,
  onOpenPlanModal,
  onOpenCustomize,
}) => {
  const [nameInput, setNameInput] = useState(studentName);
  const [cfuInput, setCfuInput] = useState(String(degreeTargetCfu));
  const [includeScansInBackup, setIncludeScansInBackup] = useState(true);
  const [syncUrlInput, setSyncUrlInput] = useState('');
  const [syncTokenInput, setSyncTokenInput] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void getSyncConfig().then((cfg) => {
      if (!active) return;
      setSyncUrlInput(cfg.serverUrl);
      setSyncTokenInput(cfg.accessToken);
    });
    return () => {
      active = false;
    };
  }, [open]);

  const syncStatus = useLiveQuery(() => getSyncStatusSnapshot(), []);

  const counts = useLiveQuery(async () => {
    const [notes, exams, whiteboards, events, flashcards, quickNotes, journalEntries, editions, scans] =
      await Promise.all([
        db.notes.toArray(),
        db.exams.toArray(),
        db.whiteboards.toArray(),
        db.calendarEvents.toArray(),
        db.flashcards.toArray(),
        db.quickNotes.toArray(),
        db.journalEntries.toArray(),
        db.editions.toArray(),
        db.scannedPages.toArray(),
      ]);
    return {
      notes: notes.filter(isActiveRecord).length,
      exams: exams.filter(isActiveRecord).length,
      whiteboards: whiteboards.filter(isActiveRecord).length,
      events: events.filter(isActiveRecord).length,
      flashcards: flashcards.filter(isActiveRecord).length,
      quickNotes: quickNotes.filter(isActiveRecord).length,
      journalEntries: journalEntries.filter(isActiveRecord).length,
      editions: editions.filter(isActiveRecord).length,
      scans: scans.filter(isActiveRecord).length,
    };
  }, []);

  if (!open) return null;

  const notify = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await setSetting('studentName', nameInput.trim() || profile.defaultUserName);
    if (profile.id === 'studente' && studentLevel === 'universita') {
      const cfuNum = Math.max(60, Math.min(360, Number(cfuInput) || 180));
      await setSetting('degreeTargetCfu', String(cfuNum));
    }
    notify('Impostazioni salvate in locale!');
  };

  const handleExport = async () => {
    const payload = await exportWorkspaceBackup({ includeScans: includeScansInBackup });
    downloadTextFile(
      `backup-${new Date().toISOString().slice(0, 10)}.smemo.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    notify(
      includeScansInBackup
        ? 'Backup completo .smemo.json scaricato!'
        : 'Backup leggero (senza scansioni) scaricato!'
    );
  };

  const handleExportMarkdownZip = async () => {
    try {
      const notes = await db.notes.toArray();
      const { bytes, fileCount } = await exportNotesMarkdownZip(notes);
      downloadBinaryFile(
        `smemo-note-markdown-${new Date().toISOString().slice(0, 10)}.zip`,
        bytes,
        'application/zip'
      );
      notify(`Export Markdown (.zip) scaricato: ${fileCount} ${fileCount === 1 ? 'nota' : 'note'}!`);
    } catch {
      notify('Errore durante la creazione dello zip Markdown.');
    }
  };

  const handleSaveSyncConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncError(null);
    await saveSyncConfig({
      serverUrl: syncUrlInput,
      accessToken: syncTokenInput,
    });
    notify('Endpoint Sync salvato in locale!');
  };

  const handleSyncNow = async () => {
    setSyncError(null);
    setSyncBusy(true);
    try {
      await saveSyncConfig({
        serverUrl: syncUrlInput,
        accessToken: syncTokenInput,
      });
      const res = await runSyncCycle();
      if (res.status === 'skipped') {
        notify(
          res.reason === 'plan_base'
            ? 'Piano Base: i dati restano 100% locali sul dispositivo.'
            : 'Inserisci prima l’URL del backend (es. http://localhost:3000).'
        );
      } else {
        const conflictNote =
          res.conflictCopiesCreated > 0
            ? ` · ${res.conflictCopiesCreated} copi${res.conflictCopiesCreated === 1 ? 'a' : 'e'} di conflitto`
            : '';
        notify(
          `Sync completato: ↑${res.pushed} ↓${res.pulled} (seq ${res.lastServerSeq})${conflictNote}`
        );
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Errore durante la sincronizzazione.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleResetSyncCursor = async () => {
    if (!window.confirm('Azzerare il cursore di sync per riscaricare tutte le modifiche dal server?')) {
      return;
    }
    await resetSyncCursor();
    notify('Cursore sync azzerato (seq 0).');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SmemoBackupPayload;
      await importWorkspaceBackup(parsed);
      notify('Backup importato con successo!');
    } catch {
      notify('Errore: file .smemo.json non valido.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Vuoi svuotare completamente i contenuti del diario locale?')) {
      return;
    }
    await clearWorkspaceData();
    notify('Contenuti eliminati. Il tuo diario è pulito!');
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="smemo-glass-card-strong flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--smemo-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <SmemoWordmark variant="black" size="sm" className="dark:brightness-0 dark:invert" />
            <span className="rounded-md bg-[#FEC502] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#111111]">
              {profile.emoji} {profile.shortLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--smemo-text-muted)] hover:bg-black/10"
            aria-label="Chiudi"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {statusMsg && (
            <div className="flex items-center gap-2 rounded-md border border-[#080808] bg-[#FEC502] px-4 py-2.5 text-sm font-extrabold text-[#080808]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Stato Privacy & Storage */}
          <div className="smemo-glass-card smemo-glass-tint-yellow flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="space-y-0.5 text-sm">
              <div className="font-bold text-[var(--smemo-text)]">
                Piano attivo: {plan === 'pro' ? 'SMEMO Pro (Anteprima)' : 'SMEMO Base (Gratis)'}
              </div>
              <p className="text-xs text-[var(--smemo-text-muted)]">
                {plan === 'pro'
                  ? 'Ad-Free, font custom, Home personalizzabile e sezioni custom attivi.'
                  : 'Tutte le funzioni core sono libere. Pro aggiunge Ad-Free e alta personalizzazione.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPlanModal}
              className="smemo-pop-btn bg-[#FEC502] px-4 py-2 text-xs font-bold uppercase text-[#111111]"
            >
              Confronta Piani
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#23B5D7]" />
              <div className="space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-extrabold text-[var(--smemo-text)]">
                    100% Made in Italy · I tuoi dati restano tuoi
                  </p>
                  <span className="inline-flex h-2.5 w-4 overflow-hidden rounded-[2px] border border-black/15" aria-hidden="true">
                    <span className="flex-1 bg-[#009246]" />
                    <span className="flex-1 bg-white" />
                    <span className="flex-1 bg-[#CE2B37]" />
                  </span>
                </div>
                <p className="text-[var(--smemo-text-muted)]">
                  Local-First e Privacy-First: nessun dato viene venduto o inviato a server esteri.
                  Tutto resta salvato solo sul tuo dispositivo e si esporta in{' '}
                  <code>.smemo.json</code>.
                </p>
                {counts && (
                  <div className="flex flex-wrap gap-2 pt-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-1">
                      <Database className="h-3.5 w-3.5 text-[#23B5D7]" />
                      {counts.notes} Note
                    </span>
                    <span className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-1">
                      {counts.journalEntries}{' '}
                      {counts.journalEntries === 1 ? 'Pagina Diario' : 'Pagine Diario'}
                    </span>
                    <span className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-1">
                      {counts.editions} {counts.editions === 1 ? 'Edizione' : 'Edizioni'}
                    </span>
                    <span className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-1">
                      {counts.scans} {counts.scans === 1 ? 'Scansione' : 'Scansioni'}
                    </span>
                    <span className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-1">
                      {counts.exams} Elementi Bacheca/Libretto
                    </span>
                    <span className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-1">
                      {counts.whiteboards} Lavagne
                    </span>
                    <span className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-1">
                      {counts.events} Eventi
                    </span>
                    <span className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-1">
                      {counts.flashcards} Schede Ripasso
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Profilo & Personalizzazione Interfaccia */}
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
                Profilo & Interfaccia
              </h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCustomize();
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--smemo-border-strong)] bg-[#FEC502] px-3 py-1 text-xs font-bold uppercase text-[#111111]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Cambia Profilo / Moduli
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Nome o titolo diario"
                className="rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-sm font-medium outline-none focus:border-[var(--smemo-ink)] sm:col-span-2"
              />
              {profile.id === 'studente' && studentLevel === 'universita' && (
                <input
                  type="number"
                  min={60}
                  max={360}
                  value={cfuInput}
                  onChange={(e) => setCfuInput(e.target.value)}
                  placeholder="Target CFU"
                  className="rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-sm font-medium outline-none focus:border-[var(--smemo-ink)]"
                />
              )}
            </div>
            <button
              type="submit"
              className="rounded-md bg-[#111111] px-4 py-2 text-xs font-bold uppercase text-[#FEC502] transition hover:opacity-90"
            >
              Salva Nome
            </button>
          </form>

          {/* Sync Cloud Italia (Pro · Anti-Lock-In REST) */}
          <div className="space-y-3 rounded-2xl border border-[var(--smemo-border)] bg-[var(--smemo-bg)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
                <Cloud className="h-4 w-4 text-[#23B5D7]" />
                Sync Cloud Italia (REST Portabile)
              </h3>
              {syncStatus && (
                <span className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] px-2 py-0.5 text-[11px] font-bold">
                  Coda: {syncStatus.pendingCount} · seq {syncStatus.lastServerSeq}
                </span>
              )}
            </div>

            {plan !== 'pro' ? (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--smemo-text-muted)]">
                <span>
                  Nel piano <strong>Base</strong> Smemo è 100% locale (zero chiamate di rete).
                  Passa a <strong>Pro</strong> per attivare il sync su backend italiano/self-hosted.
                </span>
                <button
                  type="button"
                  onClick={onOpenPlanModal}
                  className="rounded-md border border-[var(--smemo-border-strong)] bg-[#FEC502] px-3 py-1.5 font-bold uppercase text-[#111111]"
                >
                  Attiva Pro
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveSyncConfig} className="space-y-2.5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="url"
                    value={syncUrlInput}
                    onChange={(e) => setSyncUrlInput(e.target.value)}
                    placeholder="URL Backend (es. http://localhost:3000)"
                    className="rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-surface-elevated)] px-3 py-2 text-xs font-medium outline-none focus:border-[var(--smemo-ink)]"
                  />
                  <input
                    type="password"
                    value={syncTokenInput}
                    onChange={(e) => setSyncTokenInput(e.target.value)}
                    placeholder="Token Bearer (opzionale se usi cookie)"
                    className="rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-surface-elevated)] px-3 py-2 text-xs font-medium outline-none focus:border-[var(--smemo-ink)]"
                  />
                </div>
                {syncStatus?.lastSyncAt && (
                  <p className="text-[11px] text-[var(--smemo-text-muted)]">
                    Ultimo sync: {new Date(syncStatus.lastSyncAt).toLocaleString('it-IT')}
                  </p>
                )}
                {syncError && (
                  <p className="rounded-md border border-[#DA2222]/40 bg-[#DA2222]/10 px-3 py-1.5 text-xs font-semibold text-[#DA2222]">
                    {syncError}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={() => void handleSyncNow()}
                    className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#23B5D7] px-3.5 py-2 text-xs font-black uppercase text-[#080808] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
                    {syncBusy ? 'Sincronizzo...' : 'Sincronizza Ora'}
                  </button>
                  <button
                    type="submit"
                    className="rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-surface-elevated)] px-3 py-2 text-xs font-bold uppercase hover:border-[var(--smemo-ink)]"
                  >
                    Salva Endpoint
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResetSyncCursor()}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--smemo-border)] px-3 py-2 text-xs font-semibold text-[var(--smemo-text-muted)] hover:border-[var(--smemo-ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Cursore
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Backup & Portabilità */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
              <HardDrive className="h-4 w-4" />
              Portabilità & Gestione Dati
            </h3>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-xs font-semibold text-[var(--smemo-text)]">
              <input
                type="checkbox"
                checked={includeScansInBackup}
                onChange={(e) => setIncludeScansInBackup(e.target.checked)}
                className="h-4 w-4 accent-[#FEC502]"
              />
              <span>Includi pagine scansionate nel backup .smemo.json</span>
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExport}
                className="smemo-pop-btn flex items-center justify-center gap-2 bg-[#FEC502] px-4 py-2.5 text-xs font-black uppercase text-[#080808]"
              >
                <Download className="h-4 w-4" />
                Esporta .smemo.json
              </button>

              <button
                type="button"
                onClick={() => void handleExportMarkdownZip()}
                className="flex items-center justify-center gap-2 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-4 py-2.5 text-xs font-bold uppercase transition hover:border-[var(--smemo-ink)]"
              >
                <FileArchive className="h-4 w-4 text-[#E75792]" />
                Esporta Note (.md .zip)
              </button>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-4 py-2.5 text-xs font-bold uppercase transition hover:border-[var(--smemo-ink)] sm:col-span-2"
              >
                <Upload className="h-4 w-4 text-[#23B5D7]" />
                Importa Backup JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportFile}
              />

              <button
                type="button"
                onClick={handleClearAll}
                className="flex items-center justify-center gap-2 rounded-md border border-[#DA2222]/50 bg-[#DA2222]/8 px-4 py-2.5 text-xs font-bold uppercase text-[#DA2222] transition hover:bg-[#DA2222] hover:text-white sm:col-span-2"
              >
                <Trash2 className="h-4 w-4" />
                Svuota Tutti i Contenuti
              </button>
            </div>
          </div>

          {/* Moduli SMEMO */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
              Moduli SMEMO Integrati
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {SMEMO_MODULES_LIST.map((c) => (
                <div
                  key={c.name}
                  className="rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3 py-2 text-xs"
                >
                  <div className="font-extrabold">{c.name}</div>
                  <div className="mt-0.5 text-[var(--smemo-text-muted)]">{c.role}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
