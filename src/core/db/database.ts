import Dexie, { type Table } from 'dexie';
import type {
  CalendarEventItem,
  ExamItem,
  FlashcardItem,
  JournalEntry,
  NotePage,
  QuickNoteItem,
  SettingEntry,
  SmemoBackupPayload,
  WhiteboardDoc,
} from './types';

export class SmemoDB extends Dexie {
  notes!: Table<NotePage, string>;
  exams!: Table<ExamItem, string>;
  whiteboards!: Table<WhiteboardDoc, string>;
  calendarEvents!: Table<CalendarEventItem, string>;
  flashcards!: Table<FlashcardItem, string>;
  quickNotes!: Table<QuickNoteItem, string>;
  journalEntries!: Table<JournalEntry, string>;
  settings!: Table<SettingEntry, string>;

  constructor() {
    super('SmemoLocalDB');
    this.version(1).stores({
      notes: 'id, title, course, pinned, updatedAt',
      exams: 'id, name, status, examDate, priority, order, updatedAt',
      whiteboards: 'id, title, course, updatedAt',
      calendarEvents: 'id, start, category',
      flashcards: 'id, deck, dueAt, createdAt',
      quickNotes: 'id, done, createdAt',
      settings: 'key',
    });
    this.version(2).stores({
      notes: 'id, title, course, pinned, updatedAt',
      exams: 'id, name, status, examDate, priority, order, updatedAt',
      whiteboards: 'id, title, course, updatedAt',
      calendarEvents: 'id, start, category',
      flashcards: 'id, deck, dueAt, createdAt',
      quickNotes: 'id, done, createdAt',
      journalEntries: 'date, mood, updatedAt',
      settings: 'key',
    });
  }
}

export const db = new SmemoDB();

export async function getSetting(key: string, fallback: string): Promise<string> {
  const row = await db.settings.get(key);
  return row ? row.value : fallback;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value });
}

export async function exportWorkspaceBackup(): Promise<SmemoBackupPayload> {
  const [
    notes,
    exams,
    whiteboards,
    calendarEvents,
    flashcards,
    quickNotes,
    journalEntries,
    settings,
  ] = await Promise.all([
    db.notes.toArray(),
    db.exams.toArray(),
    db.whiteboards.toArray(),
    db.calendarEvents.toArray(),
    db.flashcards.toArray(),
    db.quickNotes.toArray(),
    db.journalEntries.toArray(),
    db.settings.toArray(),
  ]);

  return {
    app: 'SMEMO',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      notes,
      exams,
      whiteboards,
      calendarEvents,
      flashcards,
      quickNotes,
      journalEntries,
      settings,
    },
  };
}

export async function importWorkspaceBackup(payload: SmemoBackupPayload): Promise<void> {
  if (!payload || payload.app !== 'SMEMO' || !payload.data) {
    throw new Error('File di backup SMEMO non valido.');
  }

  await db.transaction(
    'rw',
    [
      db.notes,
      db.exams,
      db.whiteboards,
      db.calendarEvents,
      db.flashcards,
      db.quickNotes,
      db.journalEntries,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.notes.clear(),
        db.exams.clear(),
        db.whiteboards.clear(),
        db.calendarEvents.clear(),
        db.flashcards.clear(),
        db.quickNotes.clear(),
        db.journalEntries.clear(),
        db.settings.clear(),
      ]);

      if (payload.data.notes?.length) await db.notes.bulkAdd(payload.data.notes);
      if (payload.data.exams?.length) await db.exams.bulkAdd(payload.data.exams);
      if (payload.data.whiteboards?.length) await db.whiteboards.bulkAdd(payload.data.whiteboards);
      if (payload.data.calendarEvents?.length)
        await db.calendarEvents.bulkAdd(payload.data.calendarEvents);
      if (payload.data.flashcards?.length) await db.flashcards.bulkAdd(payload.data.flashcards);
      if (payload.data.quickNotes?.length) await db.quickNotes.bulkAdd(payload.data.quickNotes);
      if (payload.data.journalEntries?.length)
        await db.journalEntries.bulkAdd(payload.data.journalEntries);
      if (payload.data.settings?.length) await db.settings.bulkAdd(payload.data.settings);
      await db.settings.put({ key: 'seeded', value: 'true' });
    }
  );
}
