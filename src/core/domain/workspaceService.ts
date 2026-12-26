import { db, isActiveRecord } from '@/core/db/database';
import type {
  CalendarEventItem,
  EntityLink,
  ExamItem,
  FlashcardItem,
  JournalEntry,
  NotePage,
  QuickNoteItem,
  ScannedPage,
  SyncEntityTable,
  WhiteboardDoc,
} from '@/core/db/types';
import type { SearchDocument } from '@/core/ports/ports';
import {
  buildSearchDocuments,
  localSearchIndex,
  makeSearchDocId,
} from '@/core/domain/searchService';
import { uid } from '@/shared/lib/utils';

type PrimaryKeyOf = Record<SyncEntityTable, string | number>;

function serializeOutboxPayload(
  entityType: SyncEntityTable,
  record: Record<string, unknown>
): string {
  if (entityType === 'scannedPages') {
    // Anti-bloat rule: never enqueue inline binary dataUrl inside the JSON sync outbox.
    // Binaries travel via MediaStoragePort (S3-compatible) referenced by `remoteObjectKey`.
    const { dataUrl: _omitted, ...metadataOnly } = record;
    return JSON.stringify(metadataOnly);
  }
  return JSON.stringify(record);
}

async function enqueueUpsert(
  entityType: SyncEntityTable,
  entityId: string,
  record: Record<string, unknown>,
  now: number,
  version: number
): Promise<void> {
  if (record.localOnly === true) return;
  await db.syncOutbox.add({
    entityType,
    entityId,
    operation: 'upsert',
    updatedAt: now,
    version,
    payloadJson: serializeOutboxPayload(entityType, record),
  });
}

async function enqueueDelete(
  entityType: SyncEntityTable,
  entityId: string,
  now: number,
  version: number,
  localOnly?: boolean
): Promise<void> {
  if (localOnly === true) return;
  await db.syncOutbox.add({
    entityType,
    entityId,
    operation: 'delete',
    updatedAt: now,
    version,
  });
}

function getKeyField(entityType: SyncEntityTable): 'id' | 'date' | 'year' {
  if (entityType === 'journalEntries') return 'date';
  if (entityType === 'editions') return 'year';
  return 'id';
}

function toDbKey(entityType: SyncEntityTable, entityId: string): string | number {
  return entityType === 'editions' ? Number(entityId) : entityId;
}

/**
 * Extracts wiki-link targets (`[[Titolo Nota]]`) from plain text,
 * deduplicated and trimmed.
 */
export function extractWikiLinks(text: string): string[] {
  const regex = /\[\[([^[\]]+)\]\]/g;
  const seen = new Set<string>();
  const results: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const label = match[1].trim();
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(label);
  }
  return results;
}

export async function syncNoteWikiLinks(noteId: string, plainText: string): Promise<void> {
  const labels = extractWikiLinks(plainText);
  const allNotes = (await db.notes.toArray()).filter(isActiveRecord);
  const titleMap = new Map<string, NotePage>();
  for (const n of allNotes) {
    titleMap.set(n.title.trim().toLowerCase(), n);
  }

  const existing = await db.entityLinks
    .where('sourceId')
    .equals(noteId)
    .filter((link) => link.sourceType === 'notes')
    .toArray();

  await db.transaction('rw', db.entityLinks, async () => {
    if (existing.length > 0) {
      await db.entityLinks.bulkDelete(existing.map((l) => l.id));
    }
    const now = Date.now();
    const toInsert: EntityLink[] = [];
    for (const label of labels) {
      const target = titleMap.get(label.toLowerCase());
      if (target && target.id !== noteId) {
        toInsert.push({
          id: `link:notes:${noteId}->notes:${target.id}`,
          sourceType: 'notes',
          sourceId: noteId,
          targetType: 'notes',
          targetId: target.id,
          label,
          createdAt: now,
        });
      }
    }
    if (toInsert.length > 0) {
      await db.entityLinks.bulkPut(toInsert);
    }
  });
}

// ---------------------------------------------------------------------------
// Generic soft-delete & localOnly controls
// ---------------------------------------------------------------------------

export async function softDeleteEntity<T extends SyncEntityTable>(
  entityType: T,
  entityId: string
): Promise<boolean> {
  const table = db.table(entityType);
  const dbKey: PrimaryKeyOf[T] = toDbKey(entityType, entityId);
  const now = Date.now();
  let deleted = false;

  await db.transaction('rw', [table, db.syncOutbox, db.entityLinks], async () => {
    const existing = (await table.get(dbKey)) as Record<string, unknown> | undefined;
    if (!existing) return;

    const nextVersion = (typeof existing.version === 'number' ? existing.version : 0) + 1;
    const keyField = getKeyField(entityType);
    const updated: Record<string, unknown> = {
      ...existing,
      [keyField]: dbKey,
      updatedAt: now,
      deletedAt: now,
      version: nextVersion,
    };

    await table.put(updated);
    await enqueueDelete(entityType, entityId, now, nextVersion, existing.localOnly === true);

    const relatedLinks = await db.entityLinks
      .filter(
        (l) =>
          (l.sourceType === entityType && l.sourceId === entityId) ||
          (l.targetType === entityType && l.targetId === entityId)
      )
      .toArray();
    if (relatedLinks.length > 0) {
      await db.entityLinks.bulkDelete(relatedLinks.map((l) => l.id));
    }

    deleted = true;
  });

  if (deleted) {
    // Critical: immediately evict soft-deleted item from the local Orama index
    // so Ctrl+K never returns deleted items even before the next rebuild.
    await localSearchIndex.removeByEntity(entityType, entityId);
  }

  return deleted;
}

export async function setEntityLocalOnly(
  entityType: SyncEntityTable,
  entityId: string,
  localOnly: boolean
): Promise<void> {
  const table = db.table(entityType);
  const dbKey = toDbKey(entityType, entityId);
  const now = Date.now();

  await db.transaction('rw', [table, db.syncOutbox], async () => {
    const existing = (await table.get(dbKey)) as Record<string, unknown> | undefined;
    if (!existing) return;
    const nextVersion = (typeof existing.version === 'number' ? existing.version : 0) + 1;
    const updated = {
      ...existing,
      localOnly,
      updatedAt: now,
      version: nextVersion,
    };
    await table.put(updated);

    if (localOnly) {
      // Remove any queued unsynced operations so this record never leaves the device
      const queued = await db.syncOutbox
        .where('entityId')
        .equals(entityId)
        .filter((entry) => entry.entityType === entityType)
        .toArray();
      if (queued.length > 0) {
        await db.syncOutbox.bulkDelete(queued.map((q) => q.id!).filter((id) => id != null));
      }
    } else if (existing.deletedAt == null) {
      await enqueueUpsert(entityType, entityId, updated, now, nextVersion);
    }
  });
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export async function listActiveNotes(): Promise<NotePage[]> {
  const all = await db.notes.orderBy('updatedAt').reverse().toArray();
  return all.filter(isActiveRecord);
}

export async function createNote(
  input: Partial<Pick<NotePage, 'id' | 'title' | 'emoji' | 'course' | 'blocksJson' | 'plainText' | 'pinned' | 'localOnly'>>
): Promise<NotePage> {
  const now = Date.now();
  const note: NotePage = {
    id: input.id ?? uid('note'),
    title: input.title?.trim() || 'Nuova Nota',
    emoji: input.emoji || '💡',
    course: input.course?.trim() || 'Generale',
    blocksJson: input.blocksJson ?? JSON.stringify([{ type: 'paragraph', content: '' }]),
    plainText: input.plainText ?? '',
    pinned: input.pinned ?? false,
    localOnly: input.localOnly ?? false,
    createdAt: now,
    updatedAt: now,
    version: 1,
    deletedAt: null,
  };

  await db.transaction('rw', [db.notes, db.syncOutbox], async () => {
    await db.notes.add(note);
    await enqueueUpsert('notes', note.id, note as unknown as Record<string, unknown>, now, 1);
  });

  await localSearchIndex.upsert({
    id: makeSearchDocId('notes', note.id),
    entityType: 'notes',
    kind: 'note',
    title: `${note.emoji} ${note.title}`,
    subtitle: `Smemo Note · ${note.course}`,
    body: `${note.title} ${note.course} ${note.plainText}`,
    section: 'appunti',
    targetId: note.id,
  });

  if (note.plainText) {
    await syncNoteWikiLinks(note.id, note.plainText);
  }
  return note;
}

export async function updateNote(
  id: string,
  patch: Partial<Pick<NotePage, 'title' | 'emoji' | 'course' | 'blocksJson' | 'plainText' | 'pinned' | 'localOnly'>>
): Promise<NotePage | null> {
  const now = Date.now();
  let updated: NotePage | null = null;

  await db.transaction('rw', [db.notes, db.syncOutbox], async () => {
    const existing = await db.notes.get(id);
    if (!existing || !isActiveRecord(existing)) return;
    const nextVersion = (existing.version ?? 0) + 1;
    updated = {
      ...existing,
      ...patch,
      updatedAt: now,
      version: nextVersion,
    };
    await db.notes.put(updated);
    if (updated.localOnly !== true) {
      await enqueueUpsert(
        'notes',
        id,
        updated as unknown as Record<string, unknown>,
        now,
        nextVersion
      );
    }
  });

  if (updated) {
    const note = updated as NotePage;
    await localSearchIndex.upsert({
      id: makeSearchDocId('notes', note.id),
      entityType: 'notes',
      kind: 'note',
      title: `${note.emoji} ${note.title}`,
      subtitle: `Smemo Note · ${note.course}`,
      body: `${note.title} ${note.course} ${note.plainText}`,
      section: 'appunti',
      targetId: note.id,
    });
    if (patch.plainText !== undefined) {
      await syncNoteWikiLinks(note.id, note.plainText);
    }
  }
  return updated;
}

export async function deleteNote(id: string): Promise<boolean> {
  // Unlink scans attached to this note without deleting the scan images themselves.
  const linkedScans = await db.scannedPages.where('noteId').equals(id).toArray();
  const now = Date.now();
  await db.transaction('rw', [db.scannedPages, db.syncOutbox], async () => {
    for (const scan of linkedScans) {
      if (!isActiveRecord(scan)) continue;
      const nextVersion = (scan.version ?? 0) + 1;
      const updated = { ...scan, noteId: undefined, updatedAt: now, version: nextVersion };
      await db.scannedPages.put(updated);
      await enqueueUpsert(
        'scannedPages',
        scan.id,
        updated as unknown as Record<string, unknown>,
        now,
        nextVersion
      );
    }
  });
  return softDeleteEntity('notes', id);
}

// ---------------------------------------------------------------------------
// Exams / Calendar / Flashcards / Journal / Scans / QuickNotes / Whiteboards
// ---------------------------------------------------------------------------

export async function listActiveExams(): Promise<ExamItem[]> {
  return (await db.exams.orderBy('order').toArray()).filter(isActiveRecord);
}

export async function listActiveCalendarEvents(): Promise<CalendarEventItem[]> {
  return (await db.calendarEvents.orderBy('start').toArray()).filter(isActiveRecord);
}

export async function createCalendarEvent(
  input: Omit<CalendarEventItem, 'id' | 'updatedAt' | 'version' | 'deletedAt'> & { id?: string }
): Promise<CalendarEventItem> {
  const now = Date.now();
  const event: CalendarEventItem = {
    ...input,
    id: input.id ?? uid('ev'),
    updatedAt: now,
    version: 1,
    deletedAt: null,
  };
  await db.transaction('rw', [db.calendarEvents, db.syncOutbox], async () => {
    await db.calendarEvents.add(event);
    await enqueueUpsert(
      'calendarEvents',
      event.id,
      event as unknown as Record<string, unknown>,
      now,
      1
    );
  });
  await localSearchIndex.upsert({
    id: makeSearchDocId('calendarEvents', event.id),
    entityType: 'calendarEvents',
    kind: 'event',
    title: event.title,
    subtitle: `Smemo Calendario · ${event.start}`,
    body: `${event.title} ${event.location} ${event.description}`,
    section: 'calendario',
    targetId: event.id,
  });
  return event;
}

export async function createFlashcard(
  input: Omit<FlashcardItem, 'id' | 'createdAt' | 'updatedAt' | 'version' | 'deletedAt'> & {
    id?: string;
  }
): Promise<FlashcardItem> {
  const now = Date.now();
  const card: FlashcardItem = {
    ...input,
    id: input.id ?? uid('fc'),
    createdAt: now,
    updatedAt: now,
    version: 1,
    deletedAt: null,
  };
  await db.transaction('rw', [db.flashcards, db.syncOutbox], async () => {
    await db.flashcards.add(card);
    await enqueueUpsert('flashcards', card.id, card as unknown as Record<string, unknown>, now, 1);
  });
  await localSearchIndex.upsert({
    id: makeSearchDocId('flashcards', card.id),
    entityType: 'flashcards',
    kind: 'flashcard',
    title: card.front,
    subtitle: `Smemo Ripasso · ${card.deck}`,
    body: `${card.deck} ${card.front} ${card.back}`,
    section: 'flashcard',
    targetId: card.id,
  });
  return card;
}

export async function upsertJournalEntry(
  input: Omit<JournalEntry, 'updatedAt' | 'version' | 'deletedAt'>
): Promise<JournalEntry> {
  const now = Date.now();
  let saved!: JournalEntry;
  await db.transaction('rw', [db.journalEntries, db.syncOutbox], async () => {
    const existing = await db.journalEntries.get(input.date);
    const nextVersion = (existing?.version ?? 0) + 1;
    saved = {
      ...input,
      localOnly: input.localOnly ?? existing?.localOnly ?? false,
      updatedAt: now,
      version: nextVersion,
      deletedAt: null,
    };
    await db.journalEntries.put(saved);
    await enqueueUpsert(
      'journalEntries',
      saved.date,
      saved as unknown as Record<string, unknown>,
      now,
      nextVersion
    );
  });
  return saved;
}

export async function saveScannedPage(page: ScannedPage): Promise<ScannedPage> {
  const now = Date.now();
  let saved!: ScannedPage;
  await db.transaction('rw', [db.scannedPages, db.syncOutbox], async () => {
    const existing = await db.scannedPages.get(page.id);
    const nextVersion = (existing?.version ?? 0) + 1;
    saved = {
      ...page,
      updatedAt: now,
      version: nextVersion,
      deletedAt: null,
    };
    await db.scannedPages.put(saved);
    await enqueueUpsert(
      'scannedPages',
      saved.id,
      saved as unknown as Record<string, unknown>,
      now,
      nextVersion
    );
  });
  return saved;
}

export async function deleteScannedPage(id: string): Promise<boolean> {
  return softDeleteEntity('scannedPages', id);
}

export async function listActiveQuickNotes(): Promise<QuickNoteItem[]> {
  return (await db.quickNotes.orderBy('createdAt').reverse().toArray()).filter(isActiveRecord);
}

export async function listActiveWhiteboards(): Promise<WhiteboardDoc[]> {
  return (await db.whiteboards.orderBy('updatedAt').reverse().toArray()).filter(isActiveRecord);
}

// ---------------------------------------------------------------------------
// Workspace full-text search (Orama + soft-delete filtering)
// ---------------------------------------------------------------------------

export async function refreshSearchIndexFromDb(): Promise<SearchDocument[]> {
  const [notes, exams, whiteboards, events, flashcards] = await Promise.all([
    db.notes.toArray(),
    db.exams.toArray(),
    db.whiteboards.toArray(),
    db.calendarEvents.toArray(),
    db.flashcards.toArray(),
  ]);

  const docs = buildSearchDocuments({ notes, exams, whiteboards, events, flashcards });
  await localSearchIndex.indexAll(docs);
  return docs;
}

export async function searchWorkspace(
  query: string,
  limit = 12
): Promise<SearchDocument[]> {
  const allDocs = await refreshSearchIndexFromDb();
  if (!query.trim()) return allDocs.slice(0, Math.min(limit, 8));
  return localSearchIndex.search(query, limit);
}
