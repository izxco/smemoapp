import type { SyncEntityTable, SyncOutboxEntry, SyncStateEntry, SyncableMeta } from '@/core/ports/ports';

export type { SyncEntityTable, SyncOutboxEntry, SyncStateEntry, SyncableMeta };

export type ExamStatus = 'todo' | 'studying' | 'booked' | 'passed';
export type ExamPriority = 'low' | 'medium' | 'high';

export interface NotePage extends SyncableMeta {
  id: string;
  title: string;
  emoji: string;
  course: string;
  blocksJson: string;
  plainText: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ExamItem extends SyncableMeta {
  id: string;
  name: string;
  professor: string;
  cfu: number;
  semester: string;
  status: ExamStatus;
  grade: number | null; // 18..30
  cumLaude: boolean;
  examDate: string | null; // YYYY-MM-DD
  priority: ExamPriority;
  notes: string;
  order: number;
  updatedAt: number;
}

export interface WhiteboardDoc extends SyncableMeta {
  id: string;
  title: string;
  course: string;
  sceneJson: string;
  updatedAt: number;
}

export type CalendarCategory = 'lezione' | 'appello' | 'studio' | 'scadenza';

export interface CalendarEventItem extends SyncableMeta {
  id: string;
  title: string;
  start: string; // YYYY-MM-DD HH:mm
  end: string; // YYYY-MM-DD HH:mm
  category: CalendarCategory;
  location: string;
  description: string;
  /** Rimando opzionale alla pagina dell'agenda Smemo cartacea (es. "Edizione 2027 · 10 marzo") */
  paperRef?: string;
}

export type JournalMood = 'great' | 'energy' | 'calm' | 'stressed' | 'tired' | 'thoughtful';

export interface JournalEntry extends SyncableMeta {
  date: string; // YYYY-MM-DD (chiave primaria giornaliera)
  mood: JournalMood;
  content: string;
  highlight: string;
  paperRef?: string;
  updatedAt: number;
}

export type EditionCoverStyle = 'all-black' | 'giallo-pop' | 'blu-smemo' | 'rosa-pop' | 'classic';
export type EditionStatus = 'archived' | 'active' | 'upcoming';

export interface SmemoEdition extends SyncableMeta {
  year: number; // chiave primaria (es. 2026, 2027, 2028)
  title: string;
  tagline: string;
  coverStyle: EditionCoverStyle;
  coverImageUrl?: string;
  themeColor: string;
  status: EditionStatus;
  memoriesNote: string;
  updatedAt: number;
}

export interface FlashcardItem extends SyncableMeta {
  id: string;
  deck: string;
  front: string;
  back: string;
  cardJson: string; // serialized ts-fsrs Card
  dueAt: number;
  createdAt: number;
}

export interface QuickNoteItem extends SyncableMeta {
  id: string;
  text: string;
  color: 'yellow' | 'blue' | 'red' | 'white';
  done: boolean;
  createdAt: number;
}

export interface SettingEntry {
  key: string;
  value: string;
}

export type ScanFilterMode = 'original' | 'clean' | 'bw';

export interface ScannedPage extends SyncableMeta {
  id: string;
  date: string; // YYYY-MM-DD
  editionYear: number; // es. 2026, 2027 (collegato a Smemo Archivio)
  noteId?: string; // collegato opzionalmente a Smemo Note
  title: string;
  paperRef?: string;
  dataUrl: string; // WebP/JPEG compresso (max ~1500px) — escluso dal payload JSON di sync
  /** Chiave oggetto opaca su storage S3-compatibile (mai URL assoluto del provider). */
  remoteObjectKey?: string;
  mimeType: 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  byteSize: number;
  filter: ScanFilterMode;
  createdAt: number;
}

export interface CustomSectionChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface CustomSectionDoc extends SyncableMeta {
  id: string;
  title: string;
  emoji: string;
  accentColor: string;
  notesText: string;
  checklistJson: string; // JSON di CustomSectionChecklistItem[]
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface EntityLink extends SyncableMeta {
  id: string;
  sourceType: SyncEntityTable;
  sourceId: string;
  targetType: SyncEntityTable;
  targetId: string;
  label?: string;
  createdAt: number;
}

export interface SmemoBackupPayload {
  app: 'SMEMO';
  schemaVersion: 1;
  exportedAt: string;
  data: {
    notes: NotePage[];
    exams: ExamItem[];
    whiteboards: WhiteboardDoc[];
    calendarEvents: CalendarEventItem[];
    flashcards: FlashcardItem[];
    quickNotes: QuickNoteItem[];
    journalEntries?: JournalEntry[];
    editions?: SmemoEdition[];
    scannedPages?: ScannedPage[];
    customSections?: CustomSectionDoc[];
    entityLinks?: EntityLink[];
    settings: SettingEntry[];
  };
}
