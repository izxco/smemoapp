import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';
import {
  ChevronLeft,
  Download,
  FilePlus2,
  Pin,
  Search,
  Trash2,
} from 'lucide-react';
import { db } from '@/core/db/database';
import type { NotePage } from '@/core/db/types';
import { cn, uid } from '@/shared/lib/utils';

const EMOJI_CHOICES = ['💡', '📘', '🎨', '⚡', '🧠', '📝', '🔥', '📐', '🧪', '🎯'];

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

interface BlockNotePaneProps {
  note: NotePage;
  isDark: boolean;
  onSaveContent: (id: string, blocksJson: string, plainText: string) => void;
}

const BlockNotePane: React.FC<BlockNotePaneProps> = ({ note, isDark, onSaveContent }) => {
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

  const handleExportMarkdown = async () => {
    const md = await editor.blocksToMarkdownLossy(editor.document);
    const blob = new Blob([`# ${note.title}\n\n${md}`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'appunti'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-end gap-2 border-b border-[var(--smemo-border)] px-4 py-2">
        <span className="text-[11px] font-semibold text-[var(--smemo-text-muted)]">
          Digita <kbd className="rounded bg-[var(--smemo-surface)] px-1.5 py-0.5 font-bold">/</kbd>{' '}
          per comandi blocco · Salvataggio automatico locale
        </span>
        <button
          type="button"
          onClick={handleExportMarkdown}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--smemo-border)] px-2.5 py-1 text-xs font-semibold transition hover:border-[var(--smemo-ink)]"
        >
          <Download className="h-3.5 w-3.5" />
          .md
        </button>
      </div>
      <div className="flex-1 overflow-y-auto py-3">
        <BlockNoteView
          editor={editor}
          theme={isDark ? 'dark' : 'light'}
          onChange={handleChange}
        />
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
}

export const NotesModule: React.FC<NotesModuleProps> = ({
  selectedNoteId,
  onSelectNoteId,
  isDark,
  mobileInitialView = 'list',
  mobileViewNonce = 0,
}) => {
  const notes = useLiveQuery(() => db.notes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const [filter, setFilter] = useState('');
  const [mobileView, setMobileView] = useState<'list' | 'editor'>(mobileInitialView);

  useEffect(() => {
    setMobileView(mobileInitialView);
  }, [mobileInitialView, mobileViewNonce]);

  const filteredNotes = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const sorted = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
    if (!q) return sorted;
    return sorted.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.course.toLowerCase().includes(q) ||
        n.plainText.toLowerCase().includes(q)
    );
  }, [notes, filter]);

  const activeNote =
    notes.find((n) => n.id === selectedNoteId) ?? filteredNotes[0] ?? null;

  useEffect(() => {
    if (!selectedNoteId && activeNote) {
      onSelectNoteId(activeNote.id);
    }
  }, [selectedNoteId, activeNote, onSelectNoteId]);

  const handleCreate = async () => {
    const now = Date.now();
    const newNote: NotePage = {
      id: uid('note'),
      title: 'Nuova Nota',
      emoji: EMOJI_CHOICES[Math.floor(Math.random() * EMOJI_CHOICES.length)],
      course: 'Generale',
      blocksJson: JSON.stringify([
        { type: 'paragraph', content: '' },
      ]),
      plainText: '',
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.notes.add(newNote);
    onSelectNoteId(newNote.id);
    setMobileView('editor');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Eliminare questa pagina di appunti?')) return;
    await db.notes.delete(id);
    if (selectedNoteId === id) {
      const remaining = notes.filter((n) => n.id !== id);
      onSelectNoteId(remaining[0]?.id ?? null);
    }
  };

  const handleSaveContent = async (id: string, blocksJson: string, plainText: string) => {
    await db.notes.update(id, { blocksJson, plainText, updatedAt: Date.now() });
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-180px)] max-w-7xl flex-col gap-3 lg:h-[calc(100dvh-115px)] lg:flex-row lg:gap-4">
      {/* Colonna lista pagine (su mobile è la vista di default quando si apre Note) */}
      <div
        className={cn(
          'w-full shrink-0 flex-col rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] lg:flex lg:w-72',
          mobileView === 'list' ? 'flex min-h-[calc(100dvh-190px)] lg:min-h-0' : 'hidden'
        )}
      >
        <div className="border-b border-[var(--smemo-border)] p-4">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-base uppercase text-[var(--smemo-text)]">SMEMO NOTE</h1>
            <button
              type="button"
              onClick={handleCreate}
              className="smemo-pop-btn inline-flex items-center gap-1 bg-[#FEC502] px-2.5 py-1.5 text-xs font-bold text-[#111111]"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Nuova
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2.5 py-1.5">
            <Search className="h-3.5 w-3.5 text-[var(--smemo-text-muted)]" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filtra pagine..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {filteredNotes.map((n) => {
            const isSelected = activeNote?.id === n.id;
            return (
              <div
                key={n.id}
                onClick={() => {
                  onSelectNoteId(n.id);
                  setMobileView('editor');
                }}
                className={cn(
                  'group flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 transition',
                  isSelected
                    ? 'bg-[#FEC502] text-[#111111]'
                    : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="text-lg">{n.emoji}</span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{n.title || 'Senza titolo'}</div>
                    <div
                      className={cn(
                        'truncate text-[11px]',
                        isSelected ? 'text-[#080808]/75' : 'text-[var(--smemo-text-muted)]'
                      )}
                    >
                      {n.course}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {n.pinned && (
                    <Pin className={cn('h-3.5 w-3.5', isSelected ? 'text-[#080808]' : 'text-[#E75792]')} />
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(n.id);
                    }}
                    className={cn(
                      'rounded p-1 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100',
                      isSelected ? 'hover:bg-black/15' : 'hover:bg-[#DA2222]/10 hover:text-[#DA2222]'
                    )}
                    title="Elimina pagina"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {filteredNotes.length === 0 && (
            <div className="p-6 text-center text-xs text-[var(--smemo-text-muted)]">
              Nessuna pagina. Clicca <strong>Nuova</strong> per iniziare!
            </div>
          )}
        </div>
      </div>

      {/* Area Editor */}
      <div
        className={cn(
          'min-h-[420px] flex-1 flex-col overflow-hidden rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] lg:flex',
          mobileView === 'editor' ? 'flex' : 'hidden'
        )}
      >
        {activeNote ? (
          <>
            {/* Barra Back mobile nativa per tornare alla lista pagine */}
            <div className="flex items-center justify-between border-b border-[var(--smemo-border-subtle)] px-3 py-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[var(--smemo-text)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Tutte le pagine ({notes.length})</span>
              </button>
            </div>
            <div className="border-b border-[var(--smemo-border)] px-4 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx =
                        (EMOJI_CHOICES.indexOf(activeNote.emoji) + 1) % EMOJI_CHOICES.length;
                      db.notes.update(activeNote.id, { emoji: EMOJI_CHOICES[nextIdx] });
                    }}
                    className="rounded-xl border border-[var(--smemo-border)] bg-[var(--smemo-surface)] px-2.5 py-1.5 text-2xl transition hover:scale-105"
                    title="Cambia icona pagina"
                  >
                    {activeNote.emoji}
                  </button>
                  <input
                    value={activeNote.course}
                    onChange={(e) =>
                      db.notes.update(activeNote.id, {
                        course: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    placeholder="Categoria / Corso..."
                    className="rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--smemo-text)] outline-none focus:border-[var(--smemo-ink)]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    db.notes.update(activeNote.id, { pinned: !activeNote.pinned })
                  }
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition',
                    activeNote.pinned
                      ? 'border-[#080808] bg-[#FEC502] text-[#080808]'
                      : 'border-[var(--smemo-border)] text-[var(--smemo-text-muted)] hover:border-[var(--smemo-border-strong)]'
                  )}
                >
                  <Pin className="h-3.5 w-3.5" />
                  {activeNote.pinned ? 'Fissata' : 'Fissa in cima'}
                </button>
              </div>

              <input
                value={activeNote.title}
                onChange={(e) =>
                  db.notes.update(activeNote.id, {
                    title: e.target.value,
                    updatedAt: Date.now(),
                  })
                }
                placeholder="Titolo pagina..."
                className="mt-3 w-full bg-transparent text-2xl font-extrabold tracking-tight outline-none sm:text-3xl"
              />
            </div>

            <BlockNotePane
              key={activeNote.id}
              note={activeNote}
              isDark={isDark}
              onSaveContent={handleSaveContent}
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="font-display text-xl uppercase text-[var(--smemo-text)]">SMEMO NOTE</p>
            <p className="text-sm text-[var(--smemo-text-muted)]">
              Crea la tua prima nota a blocchi con checklist, titoli e export Markdown!
            </p>
            <button
              type="button"
              onClick={handleCreate}
              className="smemo-pop-btn bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#080808]"
            >
              Crea Pagina
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
