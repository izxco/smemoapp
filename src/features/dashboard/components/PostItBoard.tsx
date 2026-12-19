import React, { useState } from 'react';
import { Pin, Plus, Trash2 } from 'lucide-react';
import { db } from '@/core/db/database';
import type { QuickNoteItem } from '@/core/db/types';
import { cn, uid } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { SparkleBurst } from '@/shared/components/brand/SmemoStickers';

interface PostItBoardProps {
  quickNotes: QuickNoteItem[];
}

const POST_IT_STYLES: Record<string, string> = {
  yellow: 'bg-[#FEF9C3] text-[#111111] border-[#111111]/20',
  blue: 'bg-[#E0F2FE] text-[#111111] border-[#111111]/20',
  red: 'bg-[#FCE7F3] text-[#111111] border-[#111111]/20',
  white: 'bg-white text-[#111111] border-[#111111]/20',
};

const DONE_REACTIONS = ['Fatto!', 'Un pensiero in meno!', 'Spuntato!', 'Zero sbatti!'];

export const PostItBoard: React.FC<PostItBoardProps> = ({ quickNotes }) => {
  const [newPostIt, setNewPostIt] = useState('');
  const [postItColor, setPostItColor] = useState<'yellow' | 'blue' | 'red'>('yellow');
  const [burstMap, setBurstMap] = useState<Record<string, { key: number; label: string }>>({});
  const [reactionIdx, setReactionIdx] = useState(0);

  const handleAddPostIt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostIt.trim()) return;
    playSmemoSound('pop');
    await db.quickNotes.add({
      id: uid('qn'),
      text: newPostIt.trim(),
      color: postItColor,
      done: false,
      createdAt: Date.now(),
    });
    setNewPostIt('');
  };

  const togglePostIt = async (id: string, done: boolean) => {
    const nextDone = !done;
    if (nextDone) {
      playSmemoSound('check');
      const label = DONE_REACTIONS[reactionIdx % DONE_REACTIONS.length];
      setReactionIdx((i) => i + 1);
      setBurstMap((prev) => ({
        ...prev,
        [id]: { key: (prev[id]?.key ?? 0) + 1, label },
      }));
    } else {
      playSmemoSound('pop');
    }
    await db.quickNotes.update(id, { done: nextDone });
  };

  const deletePostIt = async (id: string) => {
    playSmemoSound('pop');
    await db.quickNotes.delete(id);
  };

  return (
    <div className="smemo-notebook-paper smemo-paper-card overflow-hidden bg-[var(--smemo-surface-elevated)] p-4 sm:p-6">
      {/* Sottile linea di margine verticale stile quaderno cartaceo */}
      <div
        className="pointer-events-none absolute inset-y-0 left-6 hidden w-px bg-[var(--smemo-margin-line)] sm:block"
        aria-hidden="true"
      />

      <div className="sm:pl-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#111111]/20 bg-[#E75792] text-white">
              <Pin className="h-3.5 w-3.5" />
            </span>
            <div>
              <h2 className="font-display text-lg uppercase text-[var(--smemo-text)]">
                Scrivi! · Post-it
              </h2>
              <p className="text-xs text-[var(--smemo-text-muted)]">
                Appunti rapidi sulla pagina di oggi
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleAddPostIt} className="mb-4 flex flex-wrap gap-2">
          <input
            type="text"
            value={newPostIt}
            onChange={(e) => setNewPostIt(e.target.value)}
            placeholder="Scriviti un promemoria al volo..."
            className="min-w-[180px] flex-1 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--smemo-ink)]"
          />
          <div className="flex items-center gap-1.5 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-2.5 py-1.5">
            {(
              [
                ['yellow', '#FEC502'],
                ['blue', '#23B5D7'],
                ['red', '#E75792'],
              ] as const
            ).map(([c, hex]) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setPostItColor(c);
                  playSmemoSound('pop');
                }}
                className={cn(
                  'smemo-spring-press h-4 w-4 rounded-full border border-black/20 transition-transform',
                  postItColor === c && 'scale-125 ring-1 ring-[#111111] dark:ring-[#FEC502]'
                )}
                style={{ backgroundColor: hex }}
                aria-label={`Colore ${c}`}
              />
            ))}
          </div>
          <button
            type="submit"
            className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-4 py-2 text-xs font-bold uppercase text-[#111111]"
          >
            <Plus className="h-3.5 w-3.5" />
            Attacca
          </button>
        </form>

        {quickNotes.length === 0 ? (
          <p className="font-hand py-6 text-center text-[16px] text-[var(--smemo-text-muted)]">
            Nessun post-it sulla pagina. Tutto tranquillo — o ti stai dimenticando qualcosa?
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {quickNotes.map((qn, i) => {
              const burst = burstMap[qn.id];
              return (
                <div
                  key={qn.id}
                  className={cn(
                    'smemo-spring-card group relative rounded-md border p-3.5 shadow-2xs',
                    POST_IT_STYLES[qn.color] ?? POST_IT_STYLES.yellow,
                    i % 2 === 0 ? '-rotate-[0.5deg]' : 'rotate-[0.5deg]',
                    qn.done && 'opacity-65'
                  )}
                >
                  {burst && (
                    <SparkleBurst
                      triggerKey={burst.key}
                      label={burst.label}
                      accentColor={qn.color === 'blue' ? '#23B5D7' : '#FEC502'}
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => togglePostIt(qn.id, qn.done)}
                      className="flex items-start gap-2.5 text-left"
                    >
                      <span
                        className={cn(
                          'smemo-spring-press mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#111111]/70 transition-colors',
                          qn.done ? 'bg-[#111111] text-[#FEC502]' : 'bg-white'
                        )}
                      >
                        {qn.done && (
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            className="h-3 w-3"
                            aria-hidden="true"
                          >
                            <path
                              d="M3.2 8.4L6.4 11.6L12.8 4.4"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="smemo-check-draw"
                            />
                          </svg>
                        )}
                      </span>
                      <span
                        className={cn(
                          'font-hand text-[17px] leading-snug',
                          qn.done && 'line-through'
                        )}
                      >
                        {qn.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePostIt(qn.id)}
                      className="smemo-spring-press rounded p-1 opacity-45 transition hover:bg-black/10 hover:opacity-100"
                      aria-label="Elimina post-it"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
