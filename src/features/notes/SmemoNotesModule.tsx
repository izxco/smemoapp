import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  SuggestionMenuController,
  useCreateBlockNote,
  type DefaultReactSuggestionItem,
} from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  Download,
  MoreHorizontal,
  Pin,
  Plus,
  ScanLine,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { db, isActiveRecord } from '@/core/db/database';
import {
  createNote,
  deleteNote,
  deleteScannedPage,
  linkEntities,
  listLinkableTargets,
  updateNote,
} from '@/core/domain/workspaceService';
import { EntityLinksBar } from '@/shared/components/common/EntityLinksBar';
import type { SectionId } from '@/shared/types/navigation';
import type { NotePage, ScannedPage } from '@/core/db/types';
import { cn, uid } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { SectionPrimaryCta } from '@/shared/components/common/SectionPrimaryCta';
import { PageScannerModal } from '@/features/scanner/PageScannerModal';
import { ScanLightboxModal } from '@/features/scanner/ScanLightboxModal';

const EMOJI_CHOICES = [
  '💡', '📘', '🎨', '⚡', '🧠', '📝',
  '🔥', '📐', '🧪', '🎯', '🚀', '✨',
  '📚', '🎓', '💼', '🗓️', '✅', '⭐',
  '🎧', '💻', '🔬', '🌍', '🎵', '📌',
  '💬', '🧩', '🏆', '❤️', '🌱', '☕',
  '📷', '🗂️', '🧭', '💭', '🔑', '🎁',
];

function extractPlainText(blocks: unknown[]): string {
  const parts: string[] = [];
  const walk = (node: unknown) => {
    if (!node) return;
    if (typeof node === 'string') {
      parts.push(node);
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      if (typeof obj.text === 'string') parts.push(obj.text);
      if (obj.content) walk(obj.content);
      if (obj.children) walk(obj.children);
    }
  };
  walk(blocks);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function formatRelativeDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfTarget) / 86400000);
  if (diffDays <= 0) return 'Oggi';
  if (diffDays === 1) return 'Ieri';
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}

interface BlockNotePaneProps {
  note: NotePage;
  isDark: boolean;
  onSaveContent: (id: string, blocksJson: string, plainText: string) => void;
  onRegisterExporter: (fn: () => Promise<void>) => void;
}

const BlockNotePane: React.FC<BlockNotePaneProps> = ({
  note,
  isDark,
  onSaveContent,
  onRegisterExporter,
}) => {
  const initialContent = useMemo(() => {
    try {
      const parsed = JSON.parse(note.blocksJson);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // fallback a editor vuoto
    }
    return undefined;
  }, [note.id]);

  const editor = useCreateBlockNote({ initialContent });
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    onRegisterExporter(async () => {
      const md = await editor.blocksToMarkdownLossy(editor.document);
      const blob = new Blob([`# ${note.title}\n\n${md}`], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${note.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'appunti'}.md`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }, [editor, note.title, onRegisterExporter]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleChange = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const doc = editor.document;
      const json = JSON.stringify(doc);
      const plain = extractPlainText(doc);
      onSaveContent(note.id, json, plain);
    }, 350);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto py-3">
        <BlockNoteView
          editor={editor}
          theme={isDark ? 'dark' : 'light'}
          onChange={handleChange}
        >
          <SuggestionMenuController
            triggerCharacter="@"
            getItems={async (query): Promise<DefaultReactSuggestionItem[]> => {
              const targets = await listLinkableTargets(query, {
                entityType: 'notes',
                entityId: note.id,
              });
              return targets.map((target) => ({
                title: target.emoji ? `${target.emoji} ${target.title}` : target.title,
                subtext: target.subtitle,
                group: target.kindLabel,
                badge: target.kindLabel,
                onItemClick: () => {
                  editor.insertInlineContent([
                    {
                      type: 'text',
                      text: `@${target.title}`,
                      styles: { bold: true },
                    },
                    ' ',
                  ]);
                  void linkEntities(
                    'notes',
                    note.id,
                    target.entityType,
                    target.entityId,
                    target.title
                  );
                },
              }));
            }}
          />
        </BlockNoteView>
      </div>
      <div className="hidden items-center justify-between border-t border-[var(--smemo-border-subtle)] px-5 py-1.5 text-[11px] text-[var(--smemo-text-muted)] sm:flex">
        <span>
          Digita <kbd className="rounded bg-black/8 px-1.5 py-0.5 font-bold dark:bg-white/12">/</kbd> per blocchi ·{' '}
          <kbd className="rounded bg-black/8 px-1.5 py-0.5 font-bold dark:bg-white/12">@</kbd> per collegare note, obiettivi o eventi
        </span>
        <span>Salvataggio automatico locale</span>
      </div>
    </div>
  );
};

interface NotesModuleProps {
  selectedNoteId: string | null;
  onSelectNoteId: (id: string | null) => void;
  isDark: boolean;
  mobileInitialView?: 'list' | 'editor';
  mobileViewNonce?: number;
  onNavigate?: (section: SectionId, targetId?: string) => void;
}

export const SmemoNotesModule: React.FC<NotesModuleProps> = ({
  selectedNoteId,
  onSelectNoteId,
  isDark,
  mobileInitialView = 'list',
  mobileViewNonce = 0,
  onNavigate,
}) => {
  const notes =
    useLiveQuery(
      async () => (await db.notes.orderBy('updatedAt').reverse().toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const allScans =
    useLiveQuery(
      async () =>
        (await db.scannedPages.orderBy('createdAt').reverse().toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const settings = useLiveQuery(() => db.settings.toArray(), []) ?? [];
  const activeEditionYear =
    Number(settings.find((s) => s.key === 'activeEditionYear')?.value) || 2027;

  const [filter, setFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'recent' | 'alpha'>('recent');
  const [mobileView, setMobileView] = useState<'list' | 'editor'>(mobileInitialView);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lightboxScan, setLightboxScan] = useState<ScannedPage | null>(null);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [customEmojiInput, setCustomEmojiInput] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const exporterRef = useRef<(() => Promise<void>) | null>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!actionsMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target as Node)) {
        setActionsMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActionsMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [actionsMenuOpen]);

  useEffect(() => {
    if (!emojiPickerOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setEmojiPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEmojiPickerOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [emojiPickerOpen]);

  useEffect(() => {
    setMobileView(mobileInitialView);
  }, [mobileInitialView, mobileViewNonce]);

  const pinnedCount = useMemo(() => notes.filter((n) => n.pinned).length, [notes]);

  const filteredNotes = useMemo(() => {
    const q = filter.trim().toLowerCase();
    let list = [...notes];
    if (categoryFilter === 'PINNED') {
      list = list.filter((n) => n.pinned);
    } else if (categoryFilter !== 'ALL') {
      list = list.filter((n) => n.course.trim() === categoryFilter);
    }
    if (q) {
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.course.toLowerCase().includes(q) ||
          n.plainText.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      if (Number(b.pinned) !== Number(a.pinned)) {
        return Number(b.pinned) - Number(a.pinned);
      }
      if (sortBy === 'alpha') {
        return (a.title || '').localeCompare(b.title || '');
      }
      return b.updatedAt - a.updatedAt;
    });
    return list;
  }, [notes, filter, categoryFilter, sortBy]);

  const activeNote =
    notes.find((n) => n.id === selectedNoteId) ?? filteredNotes[0] ?? null;

  const activeNoteScans = useMemo(
    () => (activeNote ? allScans.filter((s) => s.noteId === activeNote.id) : []),
    [allScans, activeNote]
  );

  useEffect(() => {
    if (!selectedNoteId && activeNote) {
      onSelectNoteId(activeNote.id);
    }
  }, [selectedNoteId, activeNote, onSelectNoteId]);

  const triggerSavedFlash = () => {
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1500);
  };

  const handleCreate = async () => {
    const defaultCategory =
      categoryFilter !== 'ALL' && categoryFilter !== 'PINNED' ? categoryFilter : 'Generale';
    const newNote = await createNote({
      id: uid('note'),
      title: 'Nuova Nota',
      emoji: EMOJI_CHOICES[Math.floor(Math.random() * EMOJI_CHOICES.length)],
      course: defaultCategory,
      blocksJson: JSON.stringify([{ type: 'paragraph', content: '' }]),
      plainText: '',
      pinned: categoryFilter === 'PINNED',
    });
    onSelectNoteId(newNote.id);
    setMobileView('editor');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Eliminare questa pagina di appunti?')) return;
    await deleteNote(id);
    if (selectedNoteId === id) {
      const remaining = notes.filter((n) => n.id !== id);
      onSelectNoteId(remaining[0]?.id ?? null);
      setMobileView('list');
    }
  };

  const handleDeleteScan = async (scanId: string) => {
    if (!window.confirm('Eliminare questa pagina scansionata?')) return;
    playSmemoSound('pop');
    await deleteScannedPage(scanId);
    setLightboxScan(null);
  };

  const handleSaveContent = async (id: string, blocksJson: string, plainText: string) => {
    await updateNote(id, { blocksJson, plainText });
    triggerSavedFlash();
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-3 pb-8 lg:h-[calc(100dvh-115px)] lg:pb-0">
      {/* CTA primaria (su mobile galleggia sopra la tab bar) */}
      <div className="flex shrink-0 items-center justify-between gap-2.5">
        <SectionPrimaryCta
          label="Nuova Nota"
          icon={Plus}
          onClick={() => void handleCreate()}
          hiddenOnMobile={mobileView === 'editor' || scannerOpen}
        />
      </div>

      <div className="flex min-h-[calc(100dvh-225px)] flex-1 flex-col gap-3 lg:min-h-0 lg:flex-row lg:gap-4">
          {/* Colonna lista pagine riorganizzata (ricerca + filtri + ordinamento + anteprime) */}
          <aside
            className={cn(
              'smemo-glass-card w-full shrink-0 flex-col overflow-hidden lg:flex lg:w-80',
              mobileView === 'list' ? 'flex min-h-[calc(100dvh-215px)] lg:min-h-0' : 'hidden'
            )}
          >
            <div className="space-y-2.5 border-b border-[var(--smemo-border-subtle)] p-3.5">
              <div className="flex items-center gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--smemo-border)] bg-white/55 px-3 py-1.5 backdrop-blur-sm dark:bg-white/[0.06]">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--smemo-text-muted)]" />
                  <input
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Cerca titolo o testo..."
                    className="w-full bg-transparent text-xs font-medium outline-none"
                  />
                  {filter && (
                    <button
                      type="button"
                      onClick={() => setFilter('')}
                      aria-label="Pulisci ricerca"
                      className="text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSmemoSound('pop');
                    setSortBy((s) => (s === 'recent' ? 'alpha' : 'recent'));
                  }}
                  title={sortBy === 'recent' ? 'Ordina A–Z' : 'Ordina per recenti'}
                  aria-label="Cambia ordinamento"
                  className="smemo-spring-press flex h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--smemo-border)] bg-white/55 px-2.5 text-[10px] font-bold uppercase text-[var(--smemo-text-muted)] hover:border-[var(--smemo-ink)] hover:text-[var(--smemo-text)] dark:bg-white/[0.06]"
                >
                  <ArrowUpDown className="h-3 w-3" />
                  <span>{sortBy === 'recent' ? 'Rec' : 'A–Z'}</span>
                </button>
              </div>

              {/* Chip filtro rapido (visibili solo quando ci sono note fissate) */}
              {pinnedCount > 0 && (
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('ALL')}
                    className={cn(
                      'shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase transition',
                      categoryFilter === 'ALL'
                        ? 'border-[#111111] bg-[#111111] text-[#FEC502] dark:border-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                        : 'border-[var(--smemo-border)] bg-white/45 text-[var(--smemo-text-muted)] dark:bg-white/[0.04]'
                    )}
                  >
                    Tutte ({notes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('PINNED')}
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase transition',
                      categoryFilter === 'PINNED'
                        ? 'border-[#E75792] bg-[#E75792] text-white'
                        : 'border-[var(--smemo-border)] bg-white/45 text-[var(--smemo-text-muted)] dark:bg-white/[0.04]'
                    )}
                  >
                    <Pin className="h-2.5 w-2.5" />
                    <span>Fissate ({pinnedCount})</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
              {filteredNotes.map((n) => {
                const isSelected = activeNote?.id === n.id;
                return (
                  <div
                    key={n.id}
                    onClick={() => {
                      playSmemoSound('pop');
                      onSelectNoteId(n.id);
                      setMobileView('editor');
                    }}
                    className={cn(
                      'smemo-spring-card group cursor-pointer rounded-2xl border p-3 transition',
                      isSelected
                        ? 'border-[#111111]/20 bg-[#FEC502] text-[#111111] shadow-[0_6px_18px_rgba(254,197,2,0.28)]'
                        : 'border-[var(--smemo-border-subtle)] bg-white/45 hover:border-[var(--smemo-ink)]/20 dark:bg-white/[0.04]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 text-lg leading-none">{n.emoji}</span>
                        <span className="truncate text-sm font-bold leading-tight">
                          {n.title || 'Senza titolo'}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {n.pinned && (
                          <Pin
                            className={cn(
                              'h-3 w-3',
                              isSelected ? 'text-[#111111]' : 'text-[#E75792]'
                            )}
                          />
                        )}
                        <span
                          className={cn(
                            'text-[10px] font-semibold',
                            isSelected ? 'text-[#111111]/70' : 'text-[var(--smemo-text-muted)]'
                          )}
                        >
                          {formatRelativeDate(n.updatedAt)}
                        </span>
                      </div>
                    </div>

                    <p
                      className={cn(
                        'mt-1 line-clamp-1 pl-7 text-[11px]',
                        isSelected ? 'text-[#111111]/75' : 'text-[var(--smemo-text-muted)]'
                      )}
                    >
                      {n.plainText || 'Pagina vuota · tocca per scrivere'}
                    </p>

                    <div className="mt-1.5 flex items-center justify-end pl-7">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDelete(n.id);
                        }}
                        className={cn(
                          'rounded-full p-1 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100',
                          isSelected ? 'hover:bg-black/15' : 'hover:bg-[#DA2222]/10 hover:text-[#DA2222]'
                        )}
                        title="Elimina pagina"
                        aria-label="Elimina pagina"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredNotes.length === 0 && (
                <div className="p-6 text-center text-xs text-[var(--smemo-text-muted)]">
                  Nessuna pagina trovata. Usa <strong>Nuova Nota</strong> in alto a sinistra per iniziare!
                </div>
              )}
            </div>
          </aside>

          {/* Area Editor pulita e focalizzata */}
          <div
            className={cn(
              'smemo-glass-card min-h-[420px] flex-1 flex-col overflow-hidden lg:flex',
              mobileView === 'editor' ? 'flex' : 'hidden'
            )}
          >
            {activeNote ? (
              <>
                {/* Header compatto: Back mobile + azioni sopra; [Emoji Picker + Titolo unico] sotto */}
                <div className="space-y-3 border-b border-[var(--smemo-border-subtle)] px-4 py-3.5 sm:px-6">
                  <div className="flex flex-nowrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMobileView('list')}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--smemo-border)] bg-white/55 px-2.5 text-xs font-semibold text-[var(--smemo-text)] lg:hidden dark:bg-white/[0.06]"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Lista</span>
                      </button>

                      {savedFlash && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          <Check className="h-3 w-3" />
                          Salvato
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          playSmemoSound('pop');
                          setScannerOpen(true);
                        }}
                        className="smemo-spring-press inline-flex h-8 items-center gap-1.5 rounded-full border border-[#111111]/15 bg-[#23B5D7] px-2.5 text-xs font-bold text-[#111111] xl:px-3"
                        title="Scansiona una pagina cartacea e allegala a questa nota"
                        aria-label="Scansiona pagina cartacea"
                      >
                        <ScanLine className="h-3.5 w-3.5" />
                        <span className="hidden xl:inline">Scansiona</span>
                      </button>

                      {/* Azioni secondarie: inline su sm+, raccolte in menu ⋯ su mobile */}
                      <div className="hidden items-center gap-1.5 sm:flex">
                        <button
                          type="button"
                          onClick={() => {
                            playSmemoSound('pop');
                            void updateNote(activeNote.id, { pinned: !activeNote.pinned });
                          }}
                          className={cn(
                            'smemo-spring-press flex h-8 w-8 items-center justify-center rounded-full border transition',
                            activeNote.pinned
                              ? 'border-[#111111]/20 bg-[#FEC502] text-[#111111]'
                              : 'border-[var(--smemo-border)] bg-white/55 text-[var(--smemo-text-muted)] dark:bg-white/[0.06]'
                          )}
                          title={activeNote.pinned ? 'Rimuovi dai fissati' : 'Fissa in cima'}
                          aria-label="Fissa nota"
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void exporterRef.current?.()}
                          className="smemo-spring-press flex h-8 items-center gap-1 rounded-full border border-[var(--smemo-border)] bg-white/55 px-2.5 text-[11px] font-bold text-[var(--smemo-text-muted)] hover:text-[var(--smemo-text)] dark:bg-white/[0.06]"
                          title="Esporta Markdown (.md)"
                          aria-label="Esporta Markdown"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span className="hidden xl:inline">.md</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDelete(activeNote.id)}
                          className="smemo-spring-press flex h-8 w-8 items-center justify-center rounded-full border border-[var(--smemo-border)] bg-white/55 text-[var(--smemo-text-muted)] hover:border-[#DA2222] hover:text-[#DA2222] dark:bg-white/[0.06]"
                          title="Elimina nota"
                          aria-label="Elimina nota"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div ref={actionsMenuRef} className="relative sm:hidden">
                        <button
                          type="button"
                          onClick={() => {
                            playSmemoSound('pop');
                            setActionsMenuOpen((v) => !v);
                          }}
                          aria-label="Altre azioni nota"
                          aria-expanded={actionsMenuOpen}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--smemo-border)] bg-white/55 text-[var(--smemo-text)] dark:bg-white/[0.06]"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>

                        {actionsMenuOpen && (
                          <div className="smemo-glass-card-strong absolute right-0 top-10 z-50 w-44 overflow-hidden rounded-2xl p-1.5 shadow-xl">
                            <button
                              type="button"
                              onClick={() => {
                                playSmemoSound('pop');
                                void updateNote(activeNote.id, { pinned: !activeNote.pinned });
                                setActionsMenuOpen(false);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-[#FEC502]/25"
                            >
                              <Pin className="h-3.5 w-3.5 text-[#FEC502]" />
                              <span>{activeNote.pinned ? 'Rimuovi fissata' : 'Fissa in cima'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void exporterRef.current?.();
                                setActionsMenuOpen(false);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-[#FEC502]/25"
                            >
                              <Download className="h-3.5 w-3.5 text-[#23B5D7]" />
                              <span>Esporta .md</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActionsMenuOpen(false);
                                void handleDelete(activeNote.id);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#DA2222] hover:bg-[#DA2222]/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Elimina nota</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Riga unica: Emoji picker cliccabile + Titolo */}
                  <div className="flex items-center gap-2.5">
                    <div ref={emojiPickerRef} className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          playSmemoSound('pop');
                          setCustomEmojiInput('');
                          setEmojiPickerOpen((prev) => !prev);
                        }}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--smemo-border)] bg-white/60 text-2xl transition hover:scale-105 hover:border-[#FEC502] dark:bg-white/[0.06]"
                        title="Scegli emoji"
                        aria-label="Scegli emoji"
                        aria-expanded={emojiPickerOpen}
                      >
                        {activeNote.emoji}
                      </button>

                      {emojiPickerOpen && (
                        <div
                          role="dialog"
                          aria-label="Scegli emoji della nota"
                          className="smemo-glass-card-strong absolute top-12 left-0 z-50 w-[264px] space-y-2.5 rounded-2xl p-3 shadow-2xl"
                        >
                          <div className="grid grid-cols-6 gap-1">
                            {EMOJI_CHOICES.map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => {
                                  playSmemoSound('pop');
                                  void updateNote(activeNote.id, { emoji: em });
                                  setEmojiPickerOpen(false);
                                }}
                                className={cn(
                                  'flex h-9 w-9 items-center justify-center rounded-lg text-lg transition hover:scale-110 hover:bg-[#FEC502]/30',
                                  activeNote.emoji === em &&
                                    'bg-[#FEC502]/45 ring-1 ring-[#111111]/30'
                                )}
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const trimmed = customEmojiInput.trim();
                              if (!trimmed) return;
                              playSmemoSound('pop');
                              void updateNote(activeNote.id, { emoji: trimmed.slice(0, 8) });
                              setCustomEmojiInput('');
                              setEmojiPickerOpen(false);
                            }}
                            className="flex items-center gap-1.5 border-t border-[var(--smemo-border-subtle)] pt-2"
                          >
                            <input
                              value={customEmojiInput}
                              onChange={(e) => setCustomEmojiInput(e.target.value)}
                              placeholder="Altra emoji..."
                              className="min-w-0 flex-1 rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2.5 py-1 text-xs outline-none focus:border-[#FEC502]"
                            />
                            <button
                              type="submit"
                              className="rounded-lg bg-[#FEC502] px-2.5 py-1 text-[11px] font-bold text-[#111111]"
                            >
                              OK
                            </button>
                          </form>
                        </div>
                      )}
                    </div>

                    <input
                      value={activeNote.title}
                      onChange={(e) =>
                        void updateNote(activeNote.id, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Titolo nota..."
                      className="font-display min-w-0 flex-1 bg-transparent text-2xl font-bold tracking-tight outline-none sm:text-3xl"
                    />
                  </div>

                  <EntityLinksBar
                    compact
                    entityType="notes"
                    entityId={activeNote.id}
                    onNavigate={onNavigate}
                  />

                  {activeNoteScans.length > 0 && (
                    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[var(--smemo-text-muted)]">
                        Scansioni ({activeNoteScans.length}):
                      </span>
                      {activeNoteScans.map((scan) => (
                        <button
                          key={scan.id}
                          type="button"
                          onClick={() => {
                            playSmemoSound('pop');
                            setLightboxScan(scan);
                          }}
                          className="smemo-spring-press relative h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--smemo-border-strong)] bg-white shadow-2xs hover:border-[#FEC502]"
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
                        className="smemo-spring-press flex h-12 w-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-[var(--smemo-border-strong)] bg-white/40 text-[var(--smemo-text-muted)] hover:border-[#23B5D7] hover:text-[#23B5D7]"
                        title="Aggiungi un'altra scansione"
                        aria-label="Aggiungi scansione"
                      >
                        <ScanLine className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <BlockNotePane
                  key={activeNote.id}
                  note={activeNote}
                  isDark={isDark}
                  onSaveContent={handleSaveContent}
                  onRegisterExporter={(fn) => {
                    exporterRef.current = fn;
                  }}
                />
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
                <p className="font-display text-xl uppercase text-[var(--smemo-text)]">
                  Seleziona o crea una nota
                </p>
                <p className="text-sm text-[var(--smemo-text-muted)]">
                  Usa il pulsante <strong>Nuova Nota</strong> in alto a sinistra per scrivere con blocchi, checklist ed export Markdown.
                </p>
              </div>
            )}
          </div>

          <PageScannerModal
            open={scannerOpen}
            onClose={() => setScannerOpen(false)}
            defaultEditionYear={activeEditionYear}
            noteId={activeNote?.id}
            defaultTitle={activeNote?.title ? `Scansione · ${activeNote.title}` : ''}
          />

          <ScanLightboxModal
            scan={lightboxScan}
            onClose={() => setLightboxScan(null)}
            onDelete={handleDeleteScan}
          />
        </div>
    </div>
  );
};
