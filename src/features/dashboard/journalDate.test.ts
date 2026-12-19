import { describe, expect, it } from 'vitest';
import {
  formatJournalChipDate,
  formatJournalDateHeading,
  shiftIsoDate,
  toLocalIsoDate,
} from './journalDate';

describe('journalDate helpers', () => {
  it('formats local dates as YYYY-MM-DD', () => {
    expect(toLocalIsoDate(new Date(2026, 11, 19, 8, 30))).toBe('2026-12-19');
  });

  it('shifts dates forward and backward across month boundaries', () => {
    expect(shiftIsoDate('2026-12-19', -1)).toBe('2026-12-18');
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftIsoDate('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('produces readable Italian headings and chip labels', () => {
    expect(formatJournalDateHeading('2026-12-19')).toMatch(/19 dicembre 2026/i);
    expect(formatJournalChipDate('2026-12-19')).toMatch(/19\s*dic/i);
  });
});
