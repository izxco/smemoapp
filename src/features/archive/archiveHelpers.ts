import type {
  CalendarEventItem,
  EditionCoverStyle,
  JournalEntry,
  NotePage,
  ScannedPage,
  SmemoEdition,
  WhiteboardDoc,
} from '@/core/db/types';

export interface EditionCoverMeta {
  label: string;
  bgClass: string;
  textClass: string;
  accentHex: string;
  spineColor: string;
}

export const EDITION_COVER_STYLES: Record<EditionCoverStyle, EditionCoverMeta> = {
  'all-black': {
    label: 'All Black',
    bgClass: 'bg-[#111111]',
    textClass: 'text-[#FEC502]',
    accentHex: '#FEC502',
    spineColor: '#27272a',
  },
  'giallo-pop': {
    label: 'Giallo Pop',
    bgClass: 'bg-[#FEC502]',
    textClass: 'text-[#111111]',
    accentHex: '#111111',
    spineColor: '#eab308',
  },
  'blu-smemo': {
    label: 'Blu Smemo',
    bgClass: 'bg-[#17243D]',
    textClass: 'text-[#6AD9F9]',
    accentHex: '#23B5D7',
    spineColor: '#0f172a',
  },
  'rosa-pop': {
    label: 'Rosa Pop',
    bgClass: 'bg-[#E75792]',
    textClass: 'text-white',
    accentHex: '#FEC502',
    spineColor: '#be185d',
  },
  classic: {
    label: 'Quadretti Classic',
    bgClass: 'bg-[#fcfcfc]',
    textClass: 'text-[#111111]',
    accentHex: '#23B5D7',
    spineColor: '#d4d4d8',
  },
};

export function getDefaultEditions(now = Date.now()): SmemoEdition[] {
  return [
    {
      year: 2026,
      title: 'Smemo 26 · Archivio',
      tagline: 'Ricordi, appunti e traguardi del 2026.',
      coverStyle: 'blu-smemo',
      themeColor: '#23B5D7',
      status: 'archived',
      memoriesNote: '',
      updatedAt: now,
    },
    {
      year: 2027,
      title: 'Smemo 27 · Dream & Love',
      tagline: 'L’edizione ufficiale attiva: pagine, idee e progetti.',
      coverStyle: 'all-black',
      coverImageUrl: './smemo-cover.jpg',
      themeColor: '#FEC502',
      status: 'active',
      memoriesNote: '',
      updatedAt: now,
    },
    {
      year: 2028,
      title: 'Smemo 28 · Prossima Edizione',
      tagline: 'Lo spazio pronto per le prossime storie del 2028.',
      coverStyle: 'rosa-pop',
      themeColor: '#E75792',
      status: 'upcoming',
      memoriesNote: '',
      updatedAt: now,
    },
  ];
}

export function extractYearFromIsoDate(isoDate: string | undefined): number | null {
  if (!isoDate) return null;
  const match = isoDate.trim().match(/^(\d{4})/);
  if (!match) return null;
  const yr = Number(match[1]);
  return Number.isFinite(yr) ? yr : null;
}

export function extractYearFromTimestamp(ts: number): number {
  return new Date(ts).getFullYear();
}

export interface EditionYearContent {
  journal: JournalEntry[];
  notes: NotePage[];
  events: CalendarEventItem[];
  whiteboards: WhiteboardDoc[];
  scannedPages: ScannedPage[];
  paperRefs: { id: string; kind: 'journal' | 'event'; date: string; title: string; paperRef: string }[];
}

export function collectEditionContent(
  year: number,
  data: {
    journalEntries: JournalEntry[];
    notes: NotePage[];
    calendarEvents: CalendarEventItem[];
    whiteboards: WhiteboardDoc[];
    scannedPages?: ScannedPage[];
  }
): EditionYearContent {
  const journal = data.journalEntries
    .filter((entry) => extractYearFromIsoDate(entry.date) === year)
    .sort((a, b) => b.date.localeCompare(a.date));

  const notes = data.notes
    .filter((n) => extractYearFromTimestamp(n.createdAt) === year || extractYearFromTimestamp(n.updatedAt) === year)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const events = data.calendarEvents
    .filter((ev) => extractYearFromIsoDate(ev.start) === year)
    .sort((a, b) => a.start.localeCompare(b.start));

  const whiteboards = data.whiteboards
    .filter((wb) => extractYearFromTimestamp(wb.updatedAt) === year)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const scannedPages = (data.scannedPages ?? [])
    .filter((sp) => sp.editionYear === year)
    .sort((a, b) => b.createdAt - a.createdAt);

  const paperRefs: EditionYearContent['paperRefs'] = [
    ...journal
      .filter((j) => Boolean(j.paperRef?.trim()))
      .map((j) => ({
        id: `j:${j.date}`,
        kind: 'journal' as const,
        date: j.date,
        title: j.highlight.trim() || 'Pagina del giorno',
        paperRef: j.paperRef!.trim(),
      })),
    ...events
      .filter((ev) => Boolean(ev.paperRef?.trim()))
      .map((ev) => ({
        id: `e:${ev.id}`,
        kind: 'event' as const,
        date: ev.start.slice(0, 10),
        title: ev.title,
        paperRef: ev.paperRef!.trim(),
      })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return { journal, notes, events, whiteboards, scannedPages, paperRefs };
}
