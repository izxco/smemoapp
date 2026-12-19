import { Rating, type Grade } from 'ts-fsrs';

export type ReviewOutcome = 'again' | 'hard' | 'good' | 'easy';

export type ProgressDotState = ReviewOutcome | 'current' | 'pending';

export interface ReviewScoreResult {
  xpDelta: number;
  nextStreak: number;
  reactionLabel: string;
  accentColor: string;
}

export function gradeToOutcome(grade: Grade): ReviewOutcome {
  switch (grade) {
    case Rating.Again:
      return 'again';
    case Rating.Hard:
      return 'hard';
    case Rating.Good:
      return 'good';
    case Rating.Easy:
      return 'easy';
  }
}

export function scoreReviewOutcome(
  outcome: ReviewOutcome,
  currentStreak: number
): ReviewScoreResult {
  switch (outcome) {
    case 'again':
      return {
        xpDelta: 0,
        nextStreak: 0,
        reactionLabel: 'Riproviamo!',
        accentColor: '#DA2222',
      };
    case 'hard': {
      const nextStreak = currentStreak + 1;
      return {
        xpDelta: 10,
        nextStreak,
        reactionLabel: 'Ci sei quasi! +10 XP',
        accentColor: '#FEC502',
      };
    }
    case 'good': {
      const nextStreak = currentStreak + 1;
      const xpDelta = 20 + (nextStreak >= 3 ? 5 : 0);
      return {
        xpDelta,
        nextStreak,
        reactionLabel: `Bene così! +${xpDelta} XP`,
        accentColor: '#23B5D7',
      };
    }
    case 'easy': {
      const nextStreak = currentStreak + 1;
      const xpDelta = 30 + (nextStreak >= 3 ? 10 : 0);
      return {
        xpDelta,
        nextStreak,
        reactionLabel: `Spaccato! +${xpDelta} XP`,
        accentColor: '#22C55E',
      };
    }
  }
}

/**
 * Costruisce una pillola di progresso compatta stile Quizzone (massimo `maxSlots` pallini).
 */
export function buildProgressDots(
  history: ReviewOutcome[],
  remainingCount: number,
  maxSlots = 10
): ProgressDotState[] {
  const safeMax = Math.max(1, maxSlots);
  const safeRemaining = Math.max(0, remainingCount);
  const total = history.length + safeRemaining;

  if (total === 0) {
    return Array.from({ length: Math.min(safeMax, 1) }, () => 'pending');
  }

  // Se le carte totali superano maxSlots, scorre la finestra per tenere visibile il pallino corrente
  if (total <= safeMax) {
    const slots: ProgressDotState[] = [...history];
    if (safeRemaining > 0) {
      slots.push('current');
      for (let i = 1; i < safeRemaining; i++) {
        slots.push('pending');
      }
    }
    return slots;
  }

  // Riserva fino a metà finestra per il cursore corrente e le prossime schede (mantenendo visibili le ultime risposte)
  const reservedUpcoming =
    safeRemaining > 0 ? Math.min(safeRemaining, Math.max(1, Math.ceil(safeMax / 2))) : 0;
  const maxHistoryVisible = Math.min(history.length, safeMax - reservedUpcoming);
  const startHistory = Math.max(0, history.length - maxHistoryVisible);
  const slots: ProgressDotState[] = history.slice(startHistory);

  if (safeRemaining > 0 && slots.length < safeMax) {
    slots.push('current');
    let pendingAdded = 1;
    while (slots.length < safeMax && pendingAdded < safeRemaining) {
      slots.push('pending');
      pendingAdded += 1;
    }
  }

  return slots.slice(0, safeMax);
}
