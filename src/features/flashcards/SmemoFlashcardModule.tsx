import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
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
import { db, isActiveRecord } from '@/core/db/database';
import {
  createFlashcard,
  deleteFlashcard,
  updateFlashcard,
} from '@/core/domain/workspaceService';
import { EntityLinksBar } from '@/shared/components/common/EntityLinksBar';
import type { SectionId } from '@/shared/types/navigation';
import type { FlashcardItem } from '@/core/db/types';
import { cn, uid } from '@/shared/lib/utils';
import { playSmemoSound } from '@/core/platform/smemoSounds';
import { SectionPrimaryCta } from '@/shared/components/common/SectionPrimaryCta';
import {
  ScallopedBadge,
  SelectionBoxFrame,
  SparkleBurst,
  XpGemBadge,
} from '@/shared/components/brand/SmemoStickers';
import {
  formatReviewInterval,
  previewFsrsSchedule,
  rateFsrsCard,
} from './fsrsHelper';
import {
  buildProgressDots,
  gradeToOutcome,
  scoreReviewOutcome,
  type ProgressDotState,
  type ReviewOutcome,
} from './sessionScoring';

const RATING_BUTTONS: { grade: Grade; label: string; sub: string; cls: string }[] = [
  {
    grade: Rating.Again,
    label: 'Da rifare',
    sub: 'Non ricordata',
    cls: 'border-[#111111] bg-[#DA2222]/12 text-[#DA2222] hover:bg-[#DA2222] hover:text-white dark:border-[#DA2222]/70',
  },
  {
    grade: Rating.Hard,
    label: 'Difficile',
    sub: 'A fatica',
    cls: 'border-[#111111] bg-[#FEC502]/25 text-[var(--smemo-text)] hover:bg-[#FEC502] hover:text-[#111111] dark:border-[#FEC502]/70',
  },
  {
    grade: Rating.Good,
    label: 'Bene',
    sub: 'Ricordata',
    cls: 'border-[#111111] bg-[#23B5D7]/20 text-[var(--smemo-text)] hover:bg-[#23B5D7] hover:text-[#111111] dark:border-[#23B5D7]/70',
  },
  {
    grade: Rating.Easy,
    label: 'Facile',
    sub: 'Perfetta!',
    cls: 'border-[#111111] bg-emerald-400/20 text-emerald-800 dark:border-emerald-400/70 dark:text-emerald-200 hover:bg-emerald-500 hover:text-white',
  },
];

const DOT_STYLES: Record<ProgressDotState, string> = {
  again: 'bg-[#DA2222]',
  hard: 'bg-[#FEC502]',
  good: 'bg-[#23B5D7]',
  easy: 'bg-emerald-500',
  current:
    'scale-125 bg-[#E75792] ring-2 ring-[#111111] ring-offset-2 ring-offset-white dark:ring-[#FEC502] dark:ring-offset-[#16181f]',
  pending: 'bg-black/15 dark:bg-white/20',
};

interface LastReactionState {
  key: number;
  outcome: ReviewOutcome;
  label: string;
  color: string;
}

interface FlashcardModuleProps {
  onNavigate?: (section: SectionId, targetId?: string) => void;
}

export const SmemoFlashcardModule: React.FC<FlashcardModuleProps> = ({ onNavigate }) => {
  const cards =
    useLiveQuery(
      async () => (await db.flashcards.orderBy('dueAt').toArray()).filter(isActiveRecord),
      []
    ) ?? [];
  const [selectedDeck, setSelectedDeck] = useState<string>('ALL');
  const [revealed, setRevealed] = useState(false);
  const [tab, setTab] = useState<'study' | 'manage'>('study');
  const [reviewedInSession, setReviewedInSession] = useState(0);

  // Stato "Quizzone Edition"
  const [sessionHistory, setSessionHistory] = useState<ReviewOutcome[]>([]);
  const [sessionXp, setSessionXp] = useState(0);
  const [xpHopKey, setXpHopKey] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lastReaction, setLastReaction] = useState<LastReactionState | null>(null);
  const [tintActive, setTintActive] = useState(false);

  const [newDeck, setNewDeck] = useState('Generale');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  useEffect(() => {
    if (!tintActive) return;
    const t = window.setTimeout(() => setTintActive(false), 550);
    return () => window.clearTimeout(t);
  }, [tintActive, lastReaction?.key]);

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

  const progressDots = useMemo(
    () => buildProgressDots(sessionHistory, dueCards.length, 10),
    [sessionHistory, dueCards.length]
  );

  const handleRate = async (grade: Grade) => {
    if (!currentCard || !previewMap) return;
    const outcome = gradeToOutcome(grade);
    const scored = scoreReviewOutcome(outcome, streak);

    if (outcome === 'again') {
      playSmemoSound('oops');
    } else if (outcome === 'hard') {
      playSmemoSound('pop');
    } else {
      playSmemoSound('success');
    }

    setSessionHistory((h) => [...h, outcome]);
    setStreak(scored.nextStreak);
    setBestStreak((b) => Math.max(b, scored.nextStreak));
    if (scored.xpDelta > 0) {
      setSessionXp((x) => x + scored.xpDelta);
      setXpHopKey((k) => k + 1);
    }
    setLastReaction((prev) => ({
      key: (prev?.key ?? 0) + 1,
      outcome,
      label: scored.reactionLabel,
      color: scored.accentColor,
    }));
    setTintActive(true);

    const updated = rateFsrsCard(currentCard.cardJson, grade, previewMap.now);
    await updateFlashcard(currentCard.id, {
      cardJson: updated.cardJson,
      dueAt: updated.dueAt,
    });
    setRevealed(false);
    setReviewedInSession((n) => n + 1);
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    playSmemoSound('pop');
    const now = Date.now();
    const empty = createEmptyCard(new Date(now - 1000));
    await createFlashcard({
      id: uid('fc'),
      deck: newDeck.trim() || 'Generale',
      front: newFront.trim(),
      back: newBack.trim(),
      cardJson: JSON.stringify(empty),
      dueAt: now - 1000,
    });
    setNewFront('');
    setNewBack('');
  };

  const handleResetDeckDue = async () => {
    playSmemoSound('pop');
    const now = Date.now() - 1000;
    await Promise.all(
      filteredCards.map((c) =>
        updateFlashcard(c.id, {
          cardJson: JSON.stringify(createEmptyCard(new Date(now))),
          dueAt: now,
        })
      )
    );
    setRevealed(false);
    setReviewedInSession(0);
    setSessionHistory([]);
    setSessionXp(0);
    setStreak(0);
    setBestStreak(0);
    setLastReaction(null);
  };

  const reactionBorderStyle =
    tintActive && lastReaction
      ? {
          borderColor: lastReaction.color,
          boxShadow: `0 0 0 3px ${lastReaction.color}28`,
        }
      : undefined;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <div className="flex flex-col items-start gap-3">
        <div>
          <h1 className="font-display text-2xl uppercase text-[var(--smemo-text)]">
            SMEMO RIPASSO · SCHEDE DI STUDIO
          </h1>
          <p className="text-sm text-[var(--smemo-text-muted)]">
            Ripetizione spaziata intelligente per memorizzare concetti, lingue, formule o nozioni.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SectionPrimaryCta
            label="Nuova Scheda"
            icon={Plus}
            onClick={() => setTab('manage')}
            hiddenOnMobile={tab === 'manage'}
          />
          <div className="smemo-glass-card flex items-center gap-1 !rounded-full p-1">
          <button
            type="button"
            onClick={() => {
              playSmemoSound('pop');
              setTab('study');
            }}
            className={cn(
              'smemo-spring-press rounded px-3 py-1.5 text-xs font-semibold uppercase transition-colors',
              tab === 'study'
                ? 'bg-[#111111] text-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                : 'text-[var(--smemo-text-muted)]'
            )}
          >
            Ripassa ({dueCards.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playSmemoSound('pop');
              setTab('manage');
            }}
            className={cn(
              'smemo-spring-press rounded px-3 py-1.5 text-xs font-semibold uppercase transition-colors',
              tab === 'manage'
                ? 'bg-[#111111] text-[#FEC502] dark:bg-[#FEC502] dark:text-[#111111]'
                : 'text-[var(--smemo-text-muted)]'
            )}
          >
            Gestisci ({cards.length})
          </button>
        </div>
        </div>
      </div>

      {/* Filtro Mazzi */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playSmemoSound('pop');
            setSelectedDeck('ALL');
            setRevealed(false);
          }}
          className={cn(
            'smemo-spring-press rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors',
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
              playSmemoSound('pop');
              setSelectedDeck(d);
              setRevealed(false);
            }}
            className={cn(
              'smemo-spring-press rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors',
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
          <div className="space-y-5">
            {/* Barra sessione: info mazzo + XP Gem Badge animato */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--smemo-text-muted)]">
              <span>
                Mazzo: <strong className="text-[var(--smemo-text)]">{currentCard.deck}</strong> ·
                Rimaste: <strong className="text-[#E75792]">{dueCards.length}</strong>
              </span>
              <XpGemBadge xp={sessionXp} streak={streak} hopKey={xpHopKey} />
            </div>

            {/* Carta interattiva Quizzone Edition */}
            <div
              className="smemo-notebook-paper smemo-glass-card relative mt-4 flex min-h-[320px] flex-col justify-between p-6 pt-8 transition-all duration-300 sm:p-8 sm:pt-9"
              style={reactionBorderStyle}
            >
              {/* Bollo ondulato numero scheda */}
              <div className="pointer-events-none absolute -top-6 left-1/2 z-20 -translate-x-1/2">
                <ScallopedBadge
                  variant="pink"
                  size="md"
                  value={String(reviewedInSession + 1)}
                  tilt="left"
                />
              </div>

              {/* Reazione sparkle su hard/good/easy */}
              {lastReaction && lastReaction.outcome !== 'again' && (
                <SparkleBurst
                  triggerKey={lastReaction.key}
                  label={lastReaction.label}
                  accentColor={lastReaction.color}
                />
              )}

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#111111] bg-[#23B5D7]/25 px-3 py-1 text-xs font-black text-[var(--smemo-text)] dark:border-[#23B5D7]/70">
                  <Brain className="h-3.5 w-3.5" />
                  {currentCard.deck}
                </span>
                <span className="text-xs font-black uppercase tracking-wider text-[var(--smemo-text-muted)]">
                  {revealed ? 'Risposta' : 'Domanda'}
                </span>
              </div>

              <motion.div
                key={currentCard.id}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.34, 1.56, 0.64, 1] }}
                className="my-6 space-y-5 text-center"
              >
                <p className="text-xl font-extrabold leading-snug sm:text-2xl">
                  {currentCard.front}
                </p>

                {revealed && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, rotate: -1 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
                    className="mx-auto max-w-2xl"
                  >
                    <SelectionBoxFrame
                      active
                      badgeText="Risposta"
                      className="rounded-sm bg-[#FEC502]/25 p-5 text-base font-semibold leading-relaxed text-[var(--smemo-text)] dark:bg-[#FEC502]/15"
                    >
                      {currentCard.back}
                    </SelectionBoxFrame>
                  </motion.div>
                )}
              </motion.div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => {
                    playSmemoSound('pop');
                    setRevealed(true);
                  }}
                  className="smemo-pop-btn mx-auto inline-flex items-center gap-2 bg-[#FEC502] px-8 py-3 text-xs font-black uppercase text-[#111111]"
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
                          'smemo-spring-card flex flex-col items-center rounded-2xl border px-3 py-3 backdrop-blur-sm',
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

            {/* Pillola progresso a pallini colorati stile Quizzone */}
            <div className="flex justify-center pt-1">
              <div
                aria-label="Progresso sessione ripasso"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--smemo-border-strong)] bg-[var(--smemo-surface-elevated)] px-4 py-2 shadow-xs"
              >
                {progressDots.map((state, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      'h-2.5 w-2.5 rounded-full transition-all duration-300',
                      DOT_STYLES[state]
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : reviewedInSession > 0 ? (
          /* Card celebrazione fine sessione stile bonus Quizzone (cornice tratteggiata + 4 pallini angolo) */
          <div className="smemo-glass-card relative overflow-hidden p-4 sm:p-6">
            <div className="relative flex flex-col items-center justify-center gap-5 rounded-md border-2 border-dashed border-[#E75792] p-8 text-center sm:p-10">
              {/* 4 corner dots */}
              <span className="pointer-events-none absolute -top-1.5 -left-1.5 h-3 w-3 rounded-full border border-[#111111] bg-[#FEC502]" aria-hidden="true" />
              <span className="pointer-events-none absolute -top-1.5 -right-1.5 h-3 w-3 rounded-full border border-[#111111] bg-[#23B5D7]" aria-hidden="true" />
              <span className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-3 w-3 rounded-full border border-[#111111] bg-[#23B5D7]" aria-hidden="true" />
              <span className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-3 w-3 rounded-full border border-[#111111] bg-[#FEC502]" aria-hidden="true" />

              <ScallopedBadge
                variant="yellow"
                size="lg"
                value={`+${sessionXp}`}
                label="XP"
                tilt="right"
                className="smemo-xp-hop"
              />

              <div className="space-y-1.5">
                <h2 className="font-display text-2xl uppercase text-[var(--smemo-text)]">
                  SESSIONE COMPLETATA!
                </h2>
                <p className="font-hand text-xl text-[var(--smemo-text-muted)]">
                  Zero sbatti. Cervello allenato alla grande!
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
                <span className="rounded-full border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-1">
                  Schede: <strong className="text-[#23B5D7]">{reviewedInSession}</strong>
                </span>
                <span className="rounded-full border border-[var(--smemo-border-strong)] bg-[var(--smemo-bg)] px-3 py-1">
                  Best streak: <strong className="text-[#E75792]">🔥 {bestStreak}x</strong>
                </span>
              </div>

              {/* Riepilogo pillola pallini */}
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--smemo-border)] bg-[var(--smemo-bg)] px-4 py-1.5">
                {progressDots.map((state, idx) => (
                  <span
                    key={idx}
                    className={cn('h-2.5 w-2.5 rounded-full', DOT_STYLES[state])}
                  />
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                {cards.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetDeckDue}
                    className="smemo-spring-press inline-flex items-center gap-1.5 rounded-lg border border-[var(--smemo-border-strong)] px-4 py-2 text-xs font-extrabold uppercase hover:bg-[#FEC502] hover:text-[#111111]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Ripassa di nuovo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playSmemoSound('pop');
                    setTab('manage');
                  }}
                  className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#111111]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Crea nuove Schede
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="smemo-glass-card flex flex-col items-center justify-center gap-4 p-10 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <div>
              <h2 className="font-display text-xl uppercase text-[var(--smemo-text)]">
                {cards.length === 0
                  ? 'CREA LA TUA PRIMA SCHEDA DI RIPASSO!'
                  : 'TUTTO RIPASSATO PER OGGI!'}
              </h2>
              <p className="font-hand mt-1 text-[17px] text-[var(--smemo-text-muted)]">
                Smemo Ripasso ti riproporrà le schede esattamente prima che inizi a dimenticarle.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {cards.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetDeckDue}
                  className="smemo-spring-press inline-flex items-center gap-1.5 rounded-lg border border-[var(--smemo-border-strong)] px-4 py-2 text-xs font-extrabold uppercase hover:bg-[#FEC502] hover:text-[#111111]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ripassa di nuovo
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playSmemoSound('pop');
                  setTab('manage');
                }}
                className="smemo-pop-btn inline-flex items-center gap-1.5 bg-[#FEC502] px-4 py-2 text-xs font-black uppercase text-[#111111]"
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
            className="smemo-glass-card space-y-3 p-5"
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
              className="smemo-pop-btn inline-flex w-full items-center justify-center gap-1.5 bg-[#FEC502] py-2.5 text-xs font-black uppercase text-[#111111]"
            >
              <Plus className="h-4 w-4" />
              Aggiungi al Mazzo
            </button>
          </form>

          {/* Lista Schede */}
          <div className="space-y-2.5 lg:col-span-2">
            {filteredCards.length === 0 ? (
              <div className="smemo-glass-card border-dashed p-8 text-center text-sm text-[var(--smemo-text-muted)]">
                Nessuna scheda in questo mazzo. Aggiungine una dal pannello a sinistra!
              </div>
            ) : (
              filteredCards.map((c) => {
                const isDue = c.dueAt <= Date.now();
                return (
                  <div
                    key={c.id}
                    className="smemo-glass-card smemo-spring-card flex items-start justify-between gap-3 p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md border border-[#111111] bg-[#FEC502] px-2 py-0.5 text-[11px] font-black text-[#111111]">
                          {c.deck}
                        </span>
                        <span
                          className={cn(
                            'text-[11px] font-extrabold',
                            isDue ? 'text-[#E75792]' : 'text-emerald-600 dark:text-emerald-400'
                          )}
                        >
                          {isDue
                            ? 'Pronta ora'
                            : `Prossimo ripasso: ${new Date(c.dueAt).toLocaleDateString('it-IT')}`}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold">{c.front}</p>
                      <p className="text-xs text-[var(--smemo-text-muted)]">{c.back}</p>
                      <EntityLinksBar
                        compact
                        entityType="flashcards"
                        entityId={c.id}
                        onNavigate={onNavigate}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playSmemoSound('pop');
                        void deleteFlashcard(c.id);
                      }}
                      className="smemo-spring-press rounded-lg p-1.5 text-[var(--smemo-text-muted)] hover:bg-[#DA2222]/10 hover:text-[#DA2222]"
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
