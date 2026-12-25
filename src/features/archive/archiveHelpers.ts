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
      year: 2020,
      title: 'Smemo 20 · Mai senza',
      tagline: 'Edizione XX: passioni, musica, storie e creatività.',
      coverStyle: 'blu-smemo',
      coverImageUrl: './covers/smemo-2020.jpg',
      themeColor: '#23B5D7',
      status: 'archived',
      memoriesNote: '',
      updatedAt: now,
    },
    {
      year: 2021,
      title: 'Smemo 21 · UniPosca Edition',
      tagline: 'Edizione speciale dedicata a creatività e segni unici.',
      coverStyle: 'classic',
      coverImageUrl: './covers/smemo-2021.jpg',
      themeColor: '#FEC502',
      status: 'archived',
      memoriesNote: '',
      updatedAt: now,
    },
    {
      year: 2022,
      title: 'Smemo 22 · Touch × Octopus',
      tagline: 'Incontri dal vivo, streetwear e voglia di ritrovarsi.',
      coverStyle: 'all-black',
      coverImageUrl: './covers/smemo-2022.jpg',
      themeColor: '#E75792',
      status: 'archived',
      memoriesNote: '',
      updatedAt: now,
    },
    {
      year: 2023,
      title: 'Smemo 23 · Fuori! × Octopus',
      tagline: 'Fuori dagli schemi tra cultura pop, fumetti e musica.',
      coverStyle: 'rosa-pop',
      coverImageUrl: './covers/smemo-2023.jpg',
      themeColor: '#EF8522',
      status: 'archived',
      memoriesNote: '',
      updatedAt: now,
    },
    {
      year: 2024,
      title: 'Smemo 24 · Octopus Edition',
      tagline: 'L’edizione 16 mesi 2023/24 dal carattere street e visionario.',
      coverStyle: 'all-black',
      coverImageUrl: './covers/smemo-2024.jpg',
      themeColor: '#8B5CF6',
      status: 'archived',
      memoriesNote: '',
      updatedAt: now,
    },
    {
      year: 2025,
      title: 'Smemo 25 · Classic Pop',
      tagline: 'Il grande ritorno dello stile Smemoranda inconfondibile.',
      coverStyle: 'rosa-pop',
      coverImageUrl: './covers/smemo-2025.jpg',
      themeColor: '#E75792',
      status: 'archived',
      memoriesNote: '',
      updatedAt: now,
    },
    {
      year: 2026,
      title: 'Smemo 26 · Agenda con Racconti',
      tagline: 'Ricordi, appunti e traguardi del 2026.',
      coverStyle: 'blu-smemo',
      coverImageUrl: './covers/smemo-2026.jpg',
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
