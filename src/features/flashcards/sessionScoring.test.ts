import { describe, expect, it } from 'vitest';
import { Rating } from 'ts-fsrs';
import {
  buildProgressDots,
  gradeToOutcome,
  scoreReviewOutcome,
} from './sessionScoring';

describe('flashcard sessionScoring', () => {
  it('maps FSRS grades to outcomes cleanly', () => {
    expect(gradeToOutcome(Rating.Again)).toBe('again');
    expect(gradeToOutcome(Rating.Hard)).toBe('hard');
    expect(gradeToOutcome(Rating.Good)).toBe('good');
    expect(gradeToOutcome(Rating.Easy)).toBe('easy');
  });

  it('awards XP and streak bonuses correctly', () => {
    const again = scoreReviewOutcome('again', 4);
    expect(again.xpDelta).toBe(0);
    expect(again.nextStreak).toBe(0);
    expect(again.reactionLabel).toBe('Riproviamo!');

    const hard = scoreReviewOutcome('hard', 0);
    expect(hard.xpDelta).toBe(10);
    expect(hard.nextStreak).toBe(1);

    const goodNoBonus = scoreReviewOutcome('good', 1);
    expect(goodNoBonus.xpDelta).toBe(20);
    expect(goodNoBonus.nextStreak).toBe(2);

    const goodWithStreakBonus = scoreReviewOutcome('good', 2);
    expect(goodWithStreakBonus.xpDelta).toBe(25);
    expect(goodWithStreakBonus.nextStreak).toBe(3);

    const easyWithStreakBonus = scoreReviewOutcome('easy', 3);
    expect(easyWithStreakBonus.xpDelta).toBe(40);
    expect(easyWithStreakBonus.nextStreak).toBe(4);
    expect(easyWithStreakBonus.reactionLabel).toBe('Spaccato! +40 XP');
  });

  it('builds a Quizzone progress dot array with current and pending slots', () => {
    expect(buildProgressDots(['good', 'again'], 3, 10)).toEqual([
      'good',
      'again',
      'current',
      'pending',
      'pending',
    ]);

    expect(buildProgressDots(['easy', 'good'], 0, 10)).toEqual(['easy', 'good']);
  });

  it('windows progress dots cleanly when total exceeds maxSlots', () => {
    const history = Array.from({ length: 12 }, () => 'good' as const);
    const dots = buildProgressDots(history, 2, 10);
    expect(dots).toHaveLength(10);
    expect(dots[8]).toBe('current');
    expect(dots[9]).toBe('pending');
  });
});
