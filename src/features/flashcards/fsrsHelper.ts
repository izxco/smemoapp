import { FSRS, createEmptyCard, type Card, type Grade, type RecordLog } from 'ts-fsrs';

const scheduler = new FSRS();

export function parseFsrsCard(cardJson: string): Card {
  try {
    const raw = JSON.parse(cardJson) as Record<string, unknown>;
    return {
      ...createEmptyCard(),
      ...raw,
      due: raw.due ? new Date(String(raw.due)) : new Date(),
      last_review: raw.last_review ? new Date(String(raw.last_review)) : undefined,
    } as Card;
  } catch {
    return createEmptyCard();
  }
}

export function previewFsrsSchedule(cardJson: string, now = new Date()): RecordLog {
  const parsed = parseFsrsCard(cardJson);
  return scheduler.repeat(parsed, now);
}

export function rateFsrsCard(
  cardJson: string,
  grade: Grade,
  now = new Date()
): { card: Card; cardJson: string; dueAt: number } {
  const preview = previewFsrsSchedule(cardJson, now);
  const updated = preview[grade].card;
  return {
    card: updated,
    cardJson: JSON.stringify(updated),
    dueAt: updated.due.getTime(),
  };
}

export function formatReviewInterval(due: Date, now: Date): string {
  const diffMin = Math.max(1, Math.round((due.getTime() - now.getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) return `${diffDays}g`;
  const diffMonths = Math.round(diffDays / 30);
  return `${diffMonths} mesi`;
}
