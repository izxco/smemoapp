import { describe, expect, it } from 'vitest';
import { Rating, createEmptyCard } from 'ts-fsrs';
import {
  formatReviewInterval,
  parseFsrsCard,
  rateFsrsCard,
} from './fsrsHelper';

describe('Scheduler Smemo Ripasso (FSRS)', () => {
  it('recupera in sicurezza da JSON corrotto creando una scheda vuota valida', () => {
    const card = parseFsrsCard('{invalid-json');
    expect(card.due).toBeInstanceOf(Date);
    expect(card.reps).toBe(0);
  });

  it('pianifica intervalli crescenti in base alla valutazione (Again < Good <= Easy)', () => {
    const now = new Date('2026-12-17T10:00:00Z');
    const emptyJson = JSON.stringify(createEmptyCard(now));

    const again = rateFsrsCard(emptyJson, Rating.Again, now);
    const good = rateFsrsCard(emptyJson, Rating.Good, now);
    const easy = rateFsrsCard(emptyJson, Rating.Easy, now);

    expect(again.dueAt).toBeGreaterThan(now.getTime());
    expect(good.dueAt).toBeGreaterThan(again.dueAt);
    expect(easy.dueAt).toBeGreaterThanOrEqual(good.dueAt);
    expect(good.card.reps).toBe(1);
  });

  it('formatta correttamente gli intervalli di ripasso in italiano', () => {
    const now = new Date('2026-12-17T10:00:00Z');
    expect(formatReviewInterval(new Date(now.getTime() + 10 * 60_000), now)).toBe('10m');
    expect(formatReviewInterval(new Date(now.getTime() + 4 * 3600_000), now)).toBe('4h');
    expect(formatReviewInterval(new Date(now.getTime() + 5 * 86400_000), now)).toBe('5g');
    expect(formatReviewInterval(new Date(now.getTime() + 65 * 86400_000), now)).toBe('2 mesi');
  });
});
