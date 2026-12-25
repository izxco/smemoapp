import { describe, expect, it } from 'vitest';
import {
  collectEditionContent,
  extractYearFromIsoDate,
  extractYearFromTimestamp,
  getDefaultEditions,
} from './archiveHelpers';

describe('archiveHelpers', () => {
  it('restituisce le 8 edizioni dal 2020 al 2027 (senza 2028/2029) con copertine reali', () => {
    const editions = getDefaultEditions(1000);
    expect(editions.map((e) => e.year)).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027]);
    expect(editions.find((e) => e.year === 2027)?.status).toBe('active');
    expect(editions.find((e) => e.year === 2027)?.coverImageUrl).toBe('./smemo-cover.jpg');
    for (const ed of editions.filter((e) => e.year < 2027)) {
      expect(ed.coverImageUrl).toBe(`./covers/smemo-${ed.year}.jpg`);
    }
  });

  it('estrae correttamente l’anno da date ISO e timestamp', () => {
    expect(extractYearFromIsoDate('2027-03-10 11:00')).toBe(2027);
    expect(extractYearFromIsoDate('2026-12-19')).toBe(2026);
    expect(extractYearFromIsoDate('invalid')).toBeNull();
    expect(extractYearFromTimestamp(new Date(2028, 0, 15).getTime())).toBe(2028);
  });

  it('raggruppa correttamente i contenuti e i rimandi cartacei per anno', () => {
    const result = collectEditionContent(2026, {
      journalEntries: [
        { date: '2026-12-19', mood: 'great', content: 'Test', highlight: 'Idea', paperRef: 'Ed. 26 · 19 dic', updatedAt: 1 },
        { date: '2027-01-02', mood: 'calm', content: 'Altro', highlight: '', updatedAt: 2 },
      ],
      notes: [
        { id: 'n1', title: 'Nota 2026', emoji: '📝', course: 'Lavoro', blocksJson: '[]', plainText: '', pinned: false, createdAt: new Date(2026, 5, 1).getTime(), updatedAt: new Date(2026, 5, 2).getTime() },
        { id: 'n2', title: 'Nota 2027', emoji: '💡', course: 'Lavoro', blocksJson: '[]', plainText: '', pinned: false, createdAt: new Date(2027, 2, 1).getTime(), updatedAt: new Date(2027, 2, 2).getTime() },
      ],
      calendarEvents: [
        { id: 'e1', title: 'Call', start: '2026-12-16 10:00', end: '2026-12-16 11:00', category: 'appello', location: '', description: '', paperRef: 'Ed. 26 · 16 dic' },
      ],
      whiteboards: [],
      scannedPages: [
        { id: 's1', date: '2026-12-19', editionYear: 2026, title: 'Schizzo', dataUrl: 'data:image/jpeg;base64,AA==', mimeType: 'image/jpeg', width: 800, height: 1000, byteSize: 5000, filter: 'clean', createdAt: 10 },
        { id: 's2', date: '2027-01-03', editionYear: 2027, title: 'Altro', dataUrl: 'data:image/jpeg;base64,AA==', mimeType: 'image/jpeg', width: 800, height: 1000, byteSize: 5000, filter: 'clean', createdAt: 20 },
      ],
    });

    expect(result.journal).toHaveLength(1);
    expect(result.notes).toHaveLength(1);
    expect(result.notes[0].title).toBe('Nota 2026');
    expect(result.events).toHaveLength(1);
    expect(result.scannedPages).toHaveLength(1);
    expect(result.scannedPages[0].title).toBe('Schizzo');
    expect(result.paperRefs).toHaveLength(2);
  });
});
