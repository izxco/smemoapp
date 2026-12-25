import React, { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { db } from '@/core/db/database';
import type { CustomSectionChecklistItem, CustomSectionDoc } from '@/core/db/types';
import { cn, uid } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';

interface CustomSectionModuleProps {
  section: CustomSectionDoc;
  onDeleted: () => void;
}

function parseChecklist(raw: string): CustomSectionChecklistItem[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const CustomSectionModule: React.FC<CustomSectionModuleProps> = ({
  section,
  onDeleted,
}) => {
  const [title, setTitle] = useState(section.title);
  const [notes, setNotes] = useState(section.notesText);
  const [items, setItems] = useState<CustomSectionChecklistItem[]>(() =>
    parseChecklist(section.checklistJson)
  );
  const [newItemText, setNewItemText] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTitle(section.title);
    setNotes(section.notesText);
    setItems(parseChecklist(section.checklistJson));
    setSaveState('idle');
  }, [section.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const scheduleSave = (next: {
    title?: string;
    notesText?: string;
    checklist?: CustomSectionChecklistItem[];
  }) => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setSaveState('saving');
    const payload = {
      title: (next.title ?? title).trim() || section.title,
      notesText: next.notesText ?? notes,
      checklistJson: JSON.stringify(next.checklist ?? items),
      updatedAt: Date.now(),
    };
    saveTimerRef.current = window.setTimeout(async () => {
      await db.customSections.update(section.id, payload);
      setSaveState('saved');
    }, 350);
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newItemText.trim();
    if (!text) return;
    playSmemoSound('pop');
    const next = [...items, { id: uid('ci'), text, done: false }];
    setItems(next);
    setNewItemText('');
    await db.customSections.update(section.id, {
      checklistJson: JSON.stringify(next),
      updatedAt: Date.now(),
    });
    setSaveState('saved');
  };

  const handleToggleItem = async (id: string) => {
    const next = items.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
    setItems(next);
    playSmemoSound('check');
    await db.customSections.update(section.id, {
      checklistJson: JSON.stringify(next),
      updatedAt: Date.now(),
    });
    setSaveState('saved');
  };

  const handleDeleteItem = async (id: string) => {
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    playSmemoSound('pop');
    await db.customSections.update(section.id, {
      checklistJson: JSON.stringify(next),
      updatedAt: Date.now(),
    });
    setSaveState('saved');
  };

  const handleDeleteSection = async () => {
    if (!window.confirm(`Vuoi eliminare la sezione "${section.title}" e tutto il suo contenuto?`)) {
      return;
    }
    playSmemoSound('pop');
    await db.customSections.delete(section.id);
    onDeleted();
  };

  const completedCount = items.filter((i) => i.done).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div className="smemo-glass-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-black/15 text-2xl shadow-sm"
            style={{ backgroundColor: section.accentColor }}
          >
            {section.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                scheduleSave({ title: e.target.value });
              }}
              aria-label="Titolo sezione personalizzata"
              className="font-display w-full bg-transparent text-2xl uppercase leading-tight text-[var(--smemo-text)] outline-none"
            />
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--smemo-text-muted)]">
              <span>Sezione personalizzata · Salvataggio locale</span>
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <Check className="h-3 w-3" />
                  Salvato
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDeleteSection}
          className="smemo-spring-press inline-flex items-center gap-1.5 rounded-full border border-[var(--smemo-border)] px-3 py-2 text-xs font-semibold text-[var(--smemo-text-muted)] hover:border-[#DA2222] hover:text-[#DA2222]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Elimina
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Checklist rapida */}
        <section className="smemo-glass-card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base uppercase">Checklist</h2>
            <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-[11px] font-bold text-[var(--smemo-text-muted)] dark:bg-white/10">
              {completedCount}/{items.length}
            </span>
          </div>

          <form onSubmit={handleAddItem} className="flex gap-2">
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder="Aggiungi una voce..."
              className="min-w-0 flex-1 rounded-full border border-[var(--smemo-border)] bg-white/55 px-3.5 py-2 text-xs font-medium outline-none backdrop-blur-sm focus:border-[var(--smemo-ink)] dark:bg-white/[0.06]"
            />
            <button
              type="submit"
              className="smemo-pop-btn inline-flex shrink-0 items-center gap-1 bg-[#FEC502] px-3.5 py-2 text-xs font-bold uppercase text-[#111111]"
            >
              <Plus className="h-3.5 w-3.5" />
              Aggiungi
            </button>
          </form>

          {items.length === 0 ? (
            <p className="font-hand py-6 text-center text-[16px] text-[var(--smemo-text-muted)]">
              Ancora nessun elemento. Aggiungi il primo qui sopra!
            </p>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/50 px-3 py-2.5 backdrop-blur-sm dark:bg-white/[0.04]"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleItem(item.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition',
                        item.done
                          ? 'border-[#111111] bg-[#FEC502] text-[#111111]'
                          : 'border-[var(--smemo-border-strong)] bg-white/80 dark:bg-white/10'
                      )}
                    >
                      {item.done && <Check className="h-3 w-3 stroke-[2.8]" />}
                    </span>
                    <span
                      className={cn(
                        'truncate text-sm font-medium',
                        item.done && 'line-through opacity-55'
                      )}
                    >
                      {item.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    aria-label="Rimuovi voce"
                    className="rounded-full p-1 text-[var(--smemo-text-muted)] hover:bg-[#DA2222]/10 hover:text-[#DA2222]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Blocco note libero */}
        <section className="smemo-notebook-paper smemo-glass-card flex flex-col space-y-3 p-5">
          <h2 className="font-display text-base uppercase">Appunti liberi</h2>
          <textarea
            rows={10}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              scheduleSave({ notesText: e.target.value });
            }}
            placeholder={`Scrivi liberamente nella tua sezione ${title}...`}
            className="font-hand min-h-[240px] flex-1 resize-y rounded-2xl border border-[var(--smemo-border-subtle)] bg-white/55 p-3.5 text-[17px] leading-relaxed text-[var(--smemo-text)] outline-none backdrop-blur-sm focus:border-[#FEC502] dark:bg-white/[0.04]"
          />
        </section>
      </div>
    </div>
  );
};
