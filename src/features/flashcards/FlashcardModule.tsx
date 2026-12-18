import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Rating, createEmptyCard, type Grade } from 'ts-fsrs';
import {
  Brain,
  CheckCircle2,
  Eye,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { db } from '@/core/db/database';
import type { FlashcardItem } from '@/core/db/types';
import { cn, uid } from '@/shared/lib/utils';
import {
  formatReviewInterval,
  previewFsrsSchedule,
  rateFsrsCard,
} from './fsrsHelper';

const RATING_BUTTONS: { grade: Grade; label: string; sub: string; cls: string }[] = [
  {
    grade: Rating.Again,
    label: 'Da rifare',
    sub: 'Non ricordata',
    cls: 'border-[#080808] bg-[#DA2222]/15 text-[#DA2222] hover:bg-[#DA2222] hover:text-white',
  },
  {
    grade: Rating.Hard,
    label: 'Difficile',
    sub: 'A fatica',
    cls: 'border-[#080808] bg-[#FEC502]/30 text-[var(--smemo-text)] hover:bg-[#FEC502] hover:text-[#080808]',
  },
  {
    grade: Rating.Good,
    label: 'Bene',
    sub: 'Ricordata',
    cls: 'border-[#080808] bg-[#23B5D7]/25 text-[var(--smemo-text)] hover:bg-[#23B5D7] hover:text-[#080808]',
  },
  {
    grade: Rating.Easy,
    label: 'Facile',
    sub: 'Perfetta!',
    cls: 'border-[#080808] bg-emerald-400/25 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500 hover:text-white',
  },
];

export const FlashcardModule: React.FC = () => {
  const cards = useLiveQuery(() => db.flashcards.orderBy('dueAt').toArray(), []) ?? [];
  const [selectedDeck, setSelectedDeck] = useState<string>('ALL');
  const [revealed, setRevealed] = useState(false);
  const [tab, setTab] = useState<'study' | 'manage'>('study');
  const [reviewedInSession, setReviewedInSession] = useState(0);

  const [newDeck, setNewDeck] = useState('Generale');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  const decks = useMemo(() => {
    const set = new Set(cards.map((c) => c.deck));
    return Array.from(set).sort();
  }, [cards]);

  const filteredCards = useMemo(
    () => (selectedDeck === 'ALL' ? cards : cards.filter((c) => c.deck === selectedDeck)),
    [cards, selectedDeck]
  );

  const dueCards = useMemo(() => {
    const now = Date.now();
    return filteredCards.filter((c) => c.dueAt <= now);
  }, [filteredCards]);

  const currentCard: FlashcardItem | null = dueCards[0] ?? null;

  const previewMap = useMemo(() => {
    if (!currentCard) return null;
    const now = new Date();
    const preview = previewFsrsSchedule(currentCard.cardJson, now);
    return { now, preview };
  }, [currentCard]);

  const handleRate = async (grade: Grade) => {
    if (!currentCard || !previewMap) return;
    const updated = rateFsrsCard(currentCard.cardJson, grade, previewMap.now);
    await db.flashcards.update(currentCard.id, {
      cardJson: updated.cardJson,
      dueAt: updated.dueAt,
    });
    setRevealed(false);
    setReviewedInSession((n) => n + 1);
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const now = Date.now();
    const empty = createEmptyCard(new Date(now - 1000));
    await db.flashcards.add({
      id: uid('fc'),
      deck: newDeck.trim() || 'Generale',
      front: newFront.trim(),
      back: newBack.trim(),
      cardJson: JSON.stringify(empty),
      dueAt: now - 1000,
      createdAt: now,
    });
    setNewFront('');
    setNewBack('');
  };

  const handleResetDeckDue = async () => {
    const now = Date.now() - 1000;
    await Promise.all(
      filteredCards.map((c) =>
        db.flashcards.update(c.id, {
          cardJson: JSON.stringify(createEmptyCard(new Date(now))),
          dueAt: now,
        })
      )
    );
    setRevealed(false);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl uppercase text-[var(--smemo-text)]">
            SMEMO RIPASSO · SCHEDE DI STUDIO
          </h1>
          <p className="text-sm text-[var(--smemo-text-muted)]">
            Ripetizione spaziata intelligente per memorizzare concetti, lingue, formule o nozioni.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] p-1">
          <button
            type="button"
            onClick={() => setTab('study')}
            className={cn(
              'rounded px-3 py-1.5 text-xs font-semibold uppercase transition',
              tab === 'study'
                ? 'bg-[#111111] text-[#FEC502]'
                : 'text-[var(--smemo-text-muted)]'
            )}
          >
            Ripassa ({dueCards.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('manage')}
            className={cn(
              'rounded px-3 py-1.5 text-xs font-semibold uppercase transition',
              tab === 'manage'
                ? 'bg-[#111111] text-[#FEC502]'
                : 'text-[var(--smemo-text-muted)]'
            )}
          >
            Gestisci ({cards.length})
          </button>
        </div>
      </div>

      {/* Filtro Mazzi */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedDeck('ALL');
            setRevealed(false);
          }}
          className={cn(
            'rounded-md border px-3 py-1.5 text-xs font-semibold transition',
            selectedDeck === 'ALL'
              ? 'border-[#111111] bg-[#FEC502] font-bold text-[#111111]'
              : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] hover:border-[var(--smemo-ink)]'
          )}
        >
          Tutti i mazzi ({cards.length})
        </button>
        {decks.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => {
              setSelectedDeck(d);
              setRevealed(false);
            }}
            className={cn(
              'rounded-md border px-3 py-1.5 text-xs font-semibold transition',
              selectedDeck === d
                ? 'border-[#111111] bg-[#FEC502] font-bold text-[#111111]'
                : 'border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] hover:border-[var(--smemo-ink)]'
            )}
          >
            {d}
          </button>
        ))}
      </div>

      {tab === 'study' ? (
        currentCard && previewMap ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--smemo-text-muted)]">
              <span>Mazzo: {currentCard.deck}</span>
              <span>
                Da ripassare ora:{' '}
                <strong className="text-[#E75792]">{dueCards.length}</strong> · Ripassate in
                sessione: <strong>{reviewedInSession}</strong>
              </span>
            </div>

            {/* Carta interattiva */}
            <div className="smemo-notebook-paper smemo-pop-card flex min-h-[300px] flex-col justify-between rounded-lg bg-[var(--smemo-surface-elevated)] p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#080808] bg-[#23B5D7]/25 px-3 py-1 text-xs font-black text-[var(--smemo-text)]">
                  <Brain className="h-3.5 w-3.5" />
                  {currentCard.deck}
                </span>
                <span className="text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
                  {revealed ? 'Risposta' : 'Domanda'}
                </span>
              </div>

              <div className="my-6 space-y-5 text-center">
                <p className="text-xl font-extrabold leading-snug sm:text-2xl">
                  {currentCard.front}
                </p>

                {revealed && (
                  <div className="mx-auto max-w-2xl rounded-md border border-[#080808] bg-[#FEC502]/30 p-5 text-base font-semibold leading-relaxed text-[var(--smemo-text)]">
                    {currentCard.back}
                  </div>
                )}
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="smemo-pop-btn mx-auto inline-flex items-center gap-2 bg-[#FEC502] px-8 py-3 text-xs font-black uppercase text-[#080808]"
                >
                  <Eye className="h-4 w-4" />
                  Mostra Risposta
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {RATING_BUTTONS.map((btn) => {
                    const nextDue = previewMap.preview[btn.grade].card.due;
                    return (
                      <button
                        key={btn.grade}
                        type="button"
                        onClick={() => handleRate(btn.grade)}
                        className={cn(
                          'flex flex-col items-center rounded-md border px-3 py-3 transition',
                          btn.cls
                        )}
                      >
                        <span className="text-sm font-black uppercase">{btn.label}</span>
                        <span className="text-[11px] font-bold opacity-85">
                          {formatReviewInterval(nextDue, previewMap.now)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="smemo-pop-card flex flex-col items-center justify-center gap-4 rounded-lg bg-[var(--smemo-surface-elevated)] p-10 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <div>
              <h2 className="font-display text-xl uppercase text-[var(--smemo-text)]">
                {cards.length === 0
                  ? 'CREA LA TUA PRIMA SCHEDA DI RIPASSO!'
                  : 'TUTTO RIPASSATO PER OGGI!'}
              </h2>
              <p className="mt-1 text-sm text-[var(--smemo-text-muted)]">
                Smemo Ripasso ti riproporrà le schede esattamente prima che inizi a dimenticarle.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {cards.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetDeckDue}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--smemo-border-strong)] px-4 py-2 text-xs font-extrabold uppercase hover:bg-[#FEC502] hover:text-[#080808]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ripassa di nuovo
                </button>
              )}
              <button
                type="button"
                onClick={() => setTab('manage')}
                className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#080808]"
              >
                <Plus className="h-3.5 w-3.5" />
                Crea nuove Schede
              </button>
            </div>
          </div>
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Form Nuova Scheda */}
          <form
            onSubmit={handleAddCard}
            className="smemo-pop-card space-y-3 rounded-lg bg-[var(--smemo-surface-elevated)] p-5"
          >
            <h2 className="flex items-center gap-2 text-base font-extrabold uppercase">
              <Sparkles className="h-4 w-4 text-[#E75792]" />
              Nuova Scheda
            </h2>
            <input
              required
              placeholder="Mazzo / Argomento (es. Inglese, Storia, Certificazione)"
              value={newDeck}
              onChange={(e) => setNewDeck(e.target.value)}
              className="w-full rounded-lg border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3.5 py-2 text-sm outline-none focus:border-[#23B5D7]"
            />
            <textarea
              required
              rows={3}
              placeholder="Fronte (Domanda o concetto chiave)"
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3.5 py-2 text-sm outline-none focus:border-[var(--smemo-border-strong)]"
            />
            <textarea
              required
              rows={3}
              placeholder="Retro (Risposta sintetica)"
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              className="w-full rounded-lg border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-3.5 py-2 text-sm outline-none focus:border-[var(--smemo-border-strong)]"
            />
            <button
              type="submit"
              className="smemo-pop-btn inline-flex w-full items-center justify-center gap-1.5 bg-[#FEC502] py-2.5 text-xs font-black uppercase text-[#080808]"
            >
              <Plus className="h-4 w-4" />
              Aggiungi al Mazzo
            </button>
          </form>

          {/* Lista Schede */}
          <div className="space-y-2.5 lg:col-span-2">
            {filteredCards.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--smemo-border)] bg-[var(--smemo-surface-elevated)] p-8 text-center text-sm text-[var(--smemo-text-muted)]">
                Nessuna scheda in questo mazzo. Aggiungine una dal pannello a sinistra!
              </div>
            ) : (
              filteredCards.map((c) => {
                const isDue = c.dueAt <= Date.now();
                return (
                  <div
                    key={c.id}
                    className="flex items-start justify-between gap-3 rounded-md border border-[var(--smemo-border-strong)] bg-[var(--smemo-surface-elevated)] p-4 "
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md border border-[#080808] bg-[#FEC502] px-2 py-0.5 text-[11px] font-black text-[#080808]">
                          {c.deck}
                        </span>
                        <span
                          className={cn(
                            'text-[11px] font-extrabold',
                            isDue ? 'text-[#E75792]' : 'text-emerald-600'
                          )}
                        >
                          {isDue
                            ? 'Pronta ora'
                            : `Prossimo ripasso: ${new Date(c.dueAt).toLocaleDateString('it-IT')}`}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold">{c.front}</p>
                      <p className="text-xs text-[var(--smemo-text-muted)]">{c.back}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => db.flashcards.delete(c.id)}
                      className="rounded-lg p-1.5 text-[var(--smemo-text-muted)] hover:bg-[#DA2222]/10 hover:text-[#DA2222]"
                      title="Elimina scheda"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
