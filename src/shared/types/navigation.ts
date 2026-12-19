export type SectionId =
  | 'oggi'
  | 'appunti'
  | 'lavagna'
  | 'kanban'
  | 'libretto'
  | 'calendario'
  | 'timer'
  | 'flashcard'
  | 'archivio'
  | 'shop';

export interface NavItemConfig {
  id: SectionId;
  label: string;
  shortLabel: string;
  tagline: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'oggi',
    label: 'Smemo Diario',
    shortLabel: 'Diario',
    tagline: 'Pagina del giorno, post-it e Smemo Timer',
  },
  {
    id: 'appunti',
    label: 'Smemo Note',
    shortLabel: 'Note',
    tagline: 'Editor appunti a blocchi e documenti',
  },
  {
    id: 'lavagna',
    label: 'Smemo Lavagna',
    shortLabel: 'Lavagna',
    tagline: 'Disegno a mano libera, mappe e schemi',
  },
  {
    id: 'kanban',
    label: 'Smemo Bacheca',
    shortLabel: 'Bacheca',
    tagline: 'Gestione esami a colonne drag & drop',
  },
  {
    id: 'libretto',
    label: 'Smemo Libretto',
    shortLabel: 'Libretto',
    tagline: 'Voti, media ponderata, CFU e grafici',
  },
  {
    id: 'calendario',
    label: 'Smemo Calendario',
    shortLabel: 'Calendario',
    tagline: 'Agenda lezioni, studio e appelli d’esame',
  },
  {
    id: 'timer',
    label: 'Smemo Timer',
    shortLabel: 'Timer',
    tagline: 'Focus Pomodoro dedicato per studio e lavoro concentrato',
  },
  {
    id: 'flashcard',
    label: 'Smemo Ripasso',
    shortLabel: 'Ripasso',
    tagline: 'Schede di studio a ripetizione spaziata',
  },
  {
    id: 'archivio',
    label: 'Smemo Archivio',
    shortLabel: 'Archivio',
    tagline: 'Le tue edizioni 2026, 2027, 2028 sfogliabili anno per anno',
  },
  {
    id: 'shop',
    label: 'Smemo Shop',
    shortLabel: 'Shop',
    tagline: 'Diari, agende, zaini e accessori ufficiali su smemoranda.it',
  },
];
