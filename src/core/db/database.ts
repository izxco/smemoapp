import Dexie, { type Table } from 'dexie';
import type {
  CalendarEventItem,
  CustomSectionDoc,
  EntityLink,
  ExamItem,
  FlashcardItem,
  JournalEntry,
  NotePage,
  QuickNoteItem,
  ScannedPage,
  SettingEntry,
  SmemoBackupPayload,
  SmemoEdition,
  SyncOutboxEntry,
  SyncStateEntry,
  WhiteboardDoc,
} from './types';

/**
 * Restituisce true se un record non è stato marcato come soft-deleted.
 */
export function isActiveRecord<T extends { deletedAt?: number | null }>(row: T): boolean {
  return row.deletedAt == null;
}

export class SmemoDB extends Dexie {
  notes!: Table<NotePage, string>;
  exams!: Table<ExamItem, string>;
  whiteboards!: Table<WhiteboardDoc, string>;
  calendarEvents!: Table<CalendarEventItem, string>;
  flashcards!: Table<FlashcardItem, string>;
  quickNotes!: Table<QuickNoteItem, string>;
  journalEntries!: Table<JournalEntry, string>;
  editions!: Table<SmemoEdition, number>;
  scannedPages!: Table<ScannedPage, string>;
  customSections!: Table<CustomSectionDoc, string>;
  settings!: Table<SettingEntry, string>;
  syncOutbox!: Table<SyncOutboxEntry, number>;
  syncState!: Table<SyncStateEntry, string>;
  entityLinks!: Table<EntityLink, string>;

  constructor(dbName = 'SmemoLocalDB') {
    super(dbName);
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
    this.version(3).stores({
      notes: 'id, title, course, pinned, updatedAt',
      exams: 'id, name, status, examDate, priority, order, updatedAt',
      whiteboards: 'id, title, course, updatedAt',
      calendarEvents: 'id, start, category',
      flashcards: 'id, deck, dueAt, createdAt',
      quickNotes: 'id, done, createdAt',
      journalEntries: 'date, mood, updatedAt',
      editions: 'year, status, updatedAt',
      settings: 'key',
    });
    this.version(4).stores({
      notes: 'id, title, course, pinned, updatedAt',
      exams: 'id, name, status, examDate, priority, order, updatedAt',
      whiteboards: 'id, title, course, updatedAt',
      calendarEvents: 'id, start, category',
      flashcards: 'id, deck, dueAt, createdAt',
      quickNotes: 'id, done, createdAt',
      journalEntries: 'date, mood, updatedAt',
      editions: 'year, status, updatedAt',
      scannedPages: 'id, date, editionYear, noteId, createdAt',
      settings: 'key',
    });
    this.version(5).stores({
      notes: 'id, title, course, pinned, updatedAt',
      exams: 'id, name, status, examDate, priority, order, updatedAt',
      whiteboards: 'id, title, course, updatedAt',
      calendarEvents: 'id, start, category',
      flashcards: 'id, deck, dueAt, createdAt',
      quickNotes: 'id, done, createdAt',
      journalEntries: 'date, mood, updatedAt',
      editions: 'year, status, updatedAt',
      scannedPages: 'id, date, editionYear, noteId, createdAt',
      customSections: 'id, order, updatedAt',
      settings: 'key',
    });
    this.version(6)
      .stores({
        notes: 'id, title, course, pinned, updatedAt, deletedAt',
        exams: 'id, name, status, examDate, priority, order, updatedAt, deletedAt',
        whiteboards: 'id, title, course, updatedAt, deletedAt',
        calendarEvents: 'id, start, category, updatedAt, deletedAt',
        flashcards: 'id, deck, dueAt, createdAt, updatedAt, deletedAt',
        quickNotes: 'id, done, createdAt, updatedAt, deletedAt',
        journalEntries: 'date, mood, updatedAt, deletedAt',
        editions: 'year, status, updatedAt, deletedAt',
        scannedPages: 'id, date, editionYear, noteId, createdAt, updatedAt, deletedAt',
        customSections: 'id, order, updatedAt, deletedAt',
        settings: 'key',
        syncOutbox: '++id, entityType, entityId, updatedAt',
        syncState: 'key',
        entityLinks: 'id, sourceType, sourceId, targetType, targetId',
      })
      .upgrade(async (tx) => {
        const now = Date.now();
        const tablesToBackfill: Array<{ name: string; fallbackKey?: 'createdAt' }> = [
          { name: 'notes', fallbackKey: 'createdAt' },
          { name: 'exams' },
          { name: 'whiteboards' },
          { name: 'calendarEvents' },
          { name: 'flashcards', fallbackKey: 'createdAt' },
          { name: 'quickNotes', fallbackKey: 'createdAt' },
          { name: 'journalEntries' },
          { name: 'editions' },
          { name: 'scannedPages', fallbackKey: 'createdAt' },
          { name: 'customSections', fallbackKey: 'createdAt' },
        ];

        for (const { name, fallbackKey } of tablesToBackfill) {
          await tx
            .table(name)
            .toCollection()
            .modify((record: Record<string, unknown>) => {
              if (typeof record.updatedAt !== 'number') {
                const fallbackVal = fallbackKey ? record[fallbackKey] : undefined;
                record.updatedAt = typeof fallbackVal === 'number' ? fallbackVal : now;
              }
              if (typeof record.version !== 'number') {
                record.version = 1;
              }
              if (record.deletedAt === undefined) {
                record.deletedAt = null;
              }
            });
        }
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

export async function exportWorkspaceBackup(options?: {
  includeScans?: boolean;
}): Promise<SmemoBackupPayload> {
  const includeScans = options?.includeScans ?? true;

  const [
    notes,
    exams,
    whiteboards,
    calendarEvents,
    flashcards,
    quickNotes,
    journalEntries,
    editions,
    scannedPages,
    customSections,
    entityLinks,
    settings,
  ] = await Promise.all([
    db.notes.toArray(),
    db.exams.toArray(),
    db.whiteboards.toArray(),
    db.calendarEvents.toArray(),
    db.flashcards.toArray(),
    db.quickNotes.toArray(),
    db.journalEntries.toArray(),
    db.editions.toArray(),
    includeScans ? db.scannedPages.toArray() : Promise.resolve(undefined),
    db.customSections.orderBy('order').toArray(),
    db.entityLinks.toArray(),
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
      editions,
      ...(includeScans ? { scannedPages } : {}),
      customSections,
      entityLinks,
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
      db.editions,
      db.scannedPages,
      db.customSections,
      db.entityLinks,
      db.syncOutbox,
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
        db.editions.clear(),
        db.scannedPages.clear(),
        db.customSections.clear(),
        db.entityLinks.clear(),
        db.syncOutbox.clear(),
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
      if (payload.data.editions?.length) await db.editions.bulkAdd(payload.data.editions);
      if (payload.data.scannedPages?.length)
        await db.scannedPages.bulkAdd(payload.data.scannedPages);
      if (payload.data.customSections?.length)
        await db.customSections.bulkAdd(payload.data.customSections);
      if (payload.data.entityLinks?.length)
        await db.entityLinks.bulkAdd(payload.data.entityLinks);
      if (payload.data.settings?.length) await db.settings.bulkAdd(payload.data.settings);
      await db.settings.put({ key: 'seeded', value: 'true' });
    }
  );
}
