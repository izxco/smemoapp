import { db, isActiveRecord } from '@/core/db/database';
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
  SmemoEdition,
  SyncEntityTable,
  WhiteboardDoc,
} from '@/core/db/types';
import type { SearchDocument } from '@/core/ports/ports';
import type { SectionId } from '@/shared/types/navigation';
import {
  buildSearchDocuments,
  localSearchIndex,
  makeSearchDocId,
} from '@/core/domain/searchService';
import { uid } from '@/shared/lib/utils';

type PrimaryKeyOf = Record<SyncEntityTable, string | number>;

export type LinkableEntityType =
  | 'notes'
  | 'exams'
  | 'calendarEvents'
  | 'whiteboards'
  | 'flashcards'
  | 'journalEntries'
  | 'scannedPages';

export interface LinkableTarget {
  entityType: LinkableEntityType;
  entityId: string;
  title: string;
  subtitle: string;
  kindLabel: string;
  badgeColor: string;
  section: SectionId;
  targetId: string;
  emoji?: string;
}

export interface ResolvedEntityLink {
  linkId: string;
  direction: 'out' | 'in';
  label?: string;
  target: LinkableTarget;
}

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

// ---------------------------------------------------------------------------
// Bidirectional Entity Links (`@` tags & `[[wiki-links]]`)
// ---------------------------------------------------------------------------

export function makeEntityLinkId(
  sourceType: SyncEntityTable,
  sourceId: string,
  targetType: SyncEntityTable,
  targetId: string
): string {
  return `link:${sourceType}:${sourceId}->${targetType}:${targetId}`;
}

export async function linkEntities(
  sourceType: SyncEntityTable,
  sourceId: string,
  targetType: SyncEntityTable,
  targetId: string,
  label?: string
): Promise<EntityLink | null> {
  if (sourceType === targetType && sourceId === targetId) return null;

  const id = makeEntityLinkId(sourceType, sourceId, targetType, targetId);
  const reverseId = makeEntityLinkId(targetType, targetId, sourceType, sourceId);
  const now = Date.now();
  let saved: EntityLink | null = null;

  await db.transaction('rw', [db.entityLinks, db.syncOutbox], async () => {
    const existing = await db.entityLinks.get(id);
    if (existing && isActiveRecord(existing)) {
      saved = existing;
      return;
    }
    const existingReverse = await db.entityLinks.get(reverseId);
    if (existingReverse && isActiveRecord(existingReverse)) {
      saved = existingReverse;
      return;
    }

    const nextVersion = (existing?.version ?? 0) + 1;
    const link: EntityLink = {
      id,
      sourceType,
      sourceId,
      targetType,
      targetId,
      label: label?.trim() || undefined,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      version: nextVersion,
      deletedAt: null,
    };
    await db.entityLinks.put(link);
    await enqueueUpsert('entityLinks', link.id, link as unknown as Record<string, unknown>, now, nextVersion);
    saved = link;
  });

  return saved;
}

export async function unlinkEntityLink(linkId: string): Promise<boolean> {
  return softDeleteEntity('entityLinks', linkId);
}

export async function unlinkEntities(
  sourceType: SyncEntityTable,
  sourceId: string,
  targetType: SyncEntityTable,
  targetId: string
): Promise<boolean> {
  const direct = await softDeleteEntity(
    'entityLinks',
    makeEntityLinkId(sourceType, sourceId, targetType, targetId)
  );
  if (direct) return true;
  return softDeleteEntity(
    'entityLinks',
    makeEntityLinkId(targetType, targetId, sourceType, sourceId)
  );
}

function buildLinkableTargetMap(snapshot: {
  notes: NotePage[];
  exams: ExamItem[];
  calendarEvents: CalendarEventItem[];
  whiteboards: WhiteboardDoc[];
  flashcards: FlashcardItem[];
  journalEntries: JournalEntry[];
  scannedPages: ScannedPage[];
}): Map<string, LinkableTarget> {
  const map = new Map<string, LinkableTarget>();

  for (const n of snapshot.notes.filter(isActiveRecord)) {
    map.set(`notes:${n.id}`, {
      entityType: 'notes',
      entityId: n.id,
      title: n.title || 'Nota senza titolo',
      subtitle: n.course || 'Smemo Note',
      kindLabel: 'Nota',
      badgeColor: '#23B5D7',
      section: 'appunti',
      targetId: n.id,
      emoji: n.emoji,
    });
  }
  for (const ex of snapshot.exams.filter(isActiveRecord)) {
    map.set(`exams:${ex.id}`, {
      entityType: 'exams',
      entityId: ex.id,
      title: ex.name,
      subtitle: ex.examDate ? `${ex.semester} · ${ex.examDate}` : ex.professor || ex.semester,
      kindLabel: 'Obiettivo',
      badgeColor: '#FEC502',
      section: 'kanban',
      targetId: ex.id,
    });
  }
  for (const ev of snapshot.calendarEvents.filter(isActiveRecord)) {
    map.set(`calendarEvents:${ev.id}`, {
      entityType: 'calendarEvents',
      entityId: ev.id,
      title: ev.title,
      subtitle: ev.location ? `${ev.start} · ${ev.location}` : ev.start,
      kindLabel: 'Evento',
      badgeColor: '#E75792',
      section: 'calendario',
      targetId: ev.id,
    });
  }
  for (const wb of snapshot.whiteboards.filter(isActiveRecord)) {
    map.set(`whiteboards:${wb.id}`, {
      entityType: 'whiteboards',
      entityId: wb.id,
      title: wb.title,
      subtitle: wb.course || 'Smemo Lavagna',
      kindLabel: 'Lavagna',
      badgeColor: '#8B5CF6',
      section: 'lavagna',
      targetId: wb.id,
    });
  }
  for (const fc of snapshot.flashcards.filter(isActiveRecord)) {
    map.set(`flashcards:${fc.id}`, {
      entityType: 'flashcards',
      entityId: fc.id,
      title: fc.front,
      subtitle: `Mazzo · ${fc.deck}`,
      kindLabel: 'Flashcard',
      badgeColor: '#22C55E',
      section: 'flashcard',
      targetId: fc.id,
    });
  }
  for (const j of snapshot.journalEntries.filter(isActiveRecord)) {
    map.set(`journalEntries:${j.date}`, {
      entityType: 'journalEntries',
      entityId: j.date,
      title: j.highlight || `Diario ${j.date}`,
      subtitle: j.date,
      kindLabel: 'Diario',
      badgeColor: '#F97316',
      section: 'oggi',
      targetId: j.date,
    });
  }
  for (const scan of snapshot.scannedPages.filter(isActiveRecord)) {
    map.set(`scannedPages:${scan.id}`, {
      entityType: 'scannedPages',
      entityId: scan.id,
      title: scan.title,
      subtitle: scan.paperRef || scan.date,
      kindLabel: 'Scansione',
      badgeColor: '#0EA5E9',
      section: 'archivio',
      targetId: scan.id,
    });
  }

  return map;
}

export async function listLinkableTargets(
  query = '',
  exclude?: { entityType: SyncEntityTable; entityId: string }
): Promise<LinkableTarget[]> {
  const [notes, exams, calendarEvents, whiteboards, flashcards, journalEntries, scannedPages] =
    await Promise.all([
      db.notes.toArray(),
      db.exams.toArray(),
      db.calendarEvents.toArray(),
      db.whiteboards.toArray(),
      db.flashcards.toArray(),
      db.journalEntries.toArray(),
      db.scannedPages.toArray(),
    ]);

  const map = buildLinkableTargetMap({
    notes,
    exams,
    calendarEvents,
    whiteboards,
    flashcards,
    journalEntries,
    scannedPages,
  });

  const q = query.trim().toLowerCase();
  const excludeKey = exclude ? `${exclude.entityType}:${exclude.entityId}` : null;

  const list = Array.from(map.entries())
    .filter(([key]) => key !== excludeKey)
    .map(([, target]) => target)
    .filter((t) => {
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.kindLabel.toLowerCase().includes(q)
      );
    });

  return list.slice(0, 40);
}

export async function getLinksForEntity(
  entityType: SyncEntityTable,
  entityId: string
): Promise<ResolvedEntityLink[]> {
  const [allLinks, notes, exams, calendarEvents, whiteboards, flashcards, journalEntries, scannedPages] =
    await Promise.all([
      db.entityLinks.toArray(),
      db.notes.toArray(),
      db.exams.toArray(),
      db.calendarEvents.toArray(),
      db.whiteboards.toArray(),
      db.flashcards.toArray(),
      db.journalEntries.toArray(),
      db.scannedPages.toArray(),
    ]);

  const targetMap = buildLinkableTargetMap({
    notes,
    exams,
    calendarEvents,
    whiteboards,
    flashcards,
    journalEntries,
    scannedPages,
  });

  const resolved: ResolvedEntityLink[] = [];
  for (const link of allLinks) {
    if (!isActiveRecord(link)) continue;
    if (link.sourceType === entityType && link.sourceId === entityId) {
      const target = targetMap.get(`${link.targetType}:${link.targetId}`);
      if (target) {
        resolved.push({ linkId: link.id, direction: 'out', label: link.label, target });
      }
    } else if (link.targetType === entityType && link.targetId === entityId) {
      const target = targetMap.get(`${link.sourceType}:${link.sourceId}`);
      if (target) {
        resolved.push({ linkId: link.id, direction: 'in', label: link.label, target });
      }
    }
  }

  return resolved;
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

  // Only manage note->note links produced via `[[Titolo]]` syntax.
  // Manual `@` cross-module links to exams/events/whiteboards/flashcards are preserved!
  const existingWikiLinks = (
    await db.entityLinks
      .where('sourceId')
      .equals(noteId)
      .filter((link) => link.sourceType === 'notes' && link.targetType === 'notes')
      .toArray()
  ).filter(isActiveRecord);

  const desiredTargetIds = new Map<string, string>();
  for (const label of labels) {
    const target = titleMap.get(label.toLowerCase());
    if (target && target.id !== noteId) {
      desiredTargetIds.set(target.id, label);
    }
  }

  for (const [targetId, label] of desiredTargetIds.entries()) {
    await linkEntities('notes', noteId, 'notes', targetId, label);
  }

  for (const old of existingWikiLinks) {
    // Only auto-remove if it matched wiki-link syntax (`label` set and no longer referenced).
    if (old.label && !desiredTargetIds.has(old.targetId)) {
      await unlinkEntityLink(old.id);
    }
  }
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

    if (entityType !== 'entityLinks') {
      const relatedLinks = await db.entityLinks
        .filter(
          (l) =>
            isActiveRecord(l) &&
            ((l.sourceType === entityType && l.sourceId === entityId) ||
              (l.targetType === entityType && l.targetId === entityId))
        )
        .toArray();
      if (relatedLinks.length > 0) {
        await db.entityLinks.bulkDelete(relatedLinks.map((l) => l.id));
        for (const l of relatedLinks) {
          await enqueueDelete('entityLinks', l.id, now, (l.version ?? 0) + 1, l.localOnly === true);
        }
      }
    }

    deleted = true;
  });

  if (deleted) {
    // Immediately evict soft-deleted item from local Orama index so Ctrl+K never shows it.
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
  input: Partial<
    Pick<
      NotePage,
      'id' | 'title' | 'emoji' | 'course' | 'blocksJson' | 'plainText' | 'pinned' | 'localOnly'
    >
  >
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
  patch: Partial<
    Pick<NotePage, 'title' | 'emoji' | 'course' | 'blocksJson' | 'plainText' | 'pinned' | 'localOnly'>
  >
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
// Exams / Objectives (Kanban + Libretto)
// ---------------------------------------------------------------------------

export async function listActiveExams(): Promise<ExamItem[]> {
  return (await db.exams.orderBy('order').toArray()).filter(isActiveRecord);
}

export async function createExam(
  input: Omit<ExamItem, 'id' | 'updatedAt' | 'version' | 'deletedAt'> & { id?: string }
): Promise<ExamItem> {
  const now = Date.now();
  const exam: ExamItem = {
    ...input,
    id: input.id ?? uid('exam'),
    updatedAt: now,
    version: 1,
    deletedAt: null,
  };
  await db.transaction('rw', [db.exams, db.syncOutbox], async () => {
    await db.exams.add(exam);
    await enqueueUpsert('exams', exam.id, exam as unknown as Record<string, unknown>, now, 1);
  });
  await localSearchIndex.upsert({
    id: makeSearchDocId('exams', exam.id),
    entityType: 'exams',
    kind: 'exam',
    title: exam.name,
    subtitle: `Smemo Bacheca · ${exam.professor || exam.semester}`,
    body: `${exam.name} ${exam.professor} ${exam.notes} ${exam.semester}`,
    section: 'kanban',
    targetId: exam.id,
  });
  return exam;
}

export async function updateExam(
  id: string,
  patch: Partial<Omit<ExamItem, 'id' | 'updatedAt' | 'version' | 'deletedAt'>>
): Promise<ExamItem | null> {
  const now = Date.now();
  let updated: ExamItem | null = null;
  await db.transaction('rw', [db.exams, db.syncOutbox], async () => {
    const existing = await db.exams.get(id);
    if (!existing || !isActiveRecord(existing)) return;
    const nextVersion = (existing.version ?? 0) + 1;
    updated = { ...existing, ...patch, updatedAt: now, version: nextVersion };
    await db.exams.put(updated);
    await enqueueUpsert('exams', id, updated as unknown as Record<string, unknown>, now, nextVersion);
  });
  if (updated) {
    const ex = updated as ExamItem;
    await localSearchIndex.upsert({
      id: makeSearchDocId('exams', ex.id),
      entityType: 'exams',
      kind: 'exam',
      title: ex.name,
      subtitle: `Smemo Bacheca · ${ex.professor || ex.semester}`,
      body: `${ex.name} ${ex.professor} ${ex.notes} ${ex.semester}`,
      section: 'kanban',
      targetId: ex.id,
    });
  }
  return updated;
}

export async function deleteExam(id: string): Promise<boolean> {
  return softDeleteEntity('exams', id);
}

// ---------------------------------------------------------------------------
// Calendar Events
// ---------------------------------------------------------------------------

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

export async function deleteCalendarEvent(id: string): Promise<boolean> {
  return softDeleteEntity('calendarEvents', id);
}

// ---------------------------------------------------------------------------
// Flashcards
// ---------------------------------------------------------------------------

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

export async function updateFlashcard(
  id: string,
  patch: Partial<Pick<FlashcardItem, 'deck' | 'front' | 'back' | 'cardJson' | 'dueAt' | 'localOnly'>>
): Promise<FlashcardItem | null> {
  const now = Date.now();
  let updated: FlashcardItem | null = null;
  await db.transaction('rw', [db.flashcards, db.syncOutbox], async () => {
    const existing = await db.flashcards.get(id);
    if (!existing || !isActiveRecord(existing)) return;
    const nextVersion = (existing.version ?? 0) + 1;
    updated = { ...existing, ...patch, updatedAt: now, version: nextVersion };
    await db.flashcards.put(updated);
    await enqueueUpsert(
      'flashcards',
      id,
      updated as unknown as Record<string, unknown>,
      now,
      nextVersion
    );
  });
  if (updated) {
    const fc = updated as FlashcardItem;
    await localSearchIndex.upsert({
      id: makeSearchDocId('flashcards', fc.id),
      entityType: 'flashcards',
      kind: 'flashcard',
      title: fc.front,
      subtitle: `Smemo Ripasso · ${fc.deck}`,
      body: `${fc.deck} ${fc.front} ${fc.back}`,
      section: 'flashcard',
      targetId: fc.id,
    });
  }
  return updated;
}

export async function deleteFlashcard(id: string): Promise<boolean> {
  return softDeleteEntity('flashcards', id);
}

// ---------------------------------------------------------------------------
// Whiteboards
// ---------------------------------------------------------------------------

export async function listActiveWhiteboards(): Promise<WhiteboardDoc[]> {
  return (await db.whiteboards.orderBy('updatedAt').reverse().toArray()).filter(isActiveRecord);
}

export async function createWhiteboard(
  input: Omit<WhiteboardDoc, 'id' | 'updatedAt' | 'version' | 'deletedAt'> & { id?: string }
): Promise<WhiteboardDoc> {
  const now = Date.now();
  const doc: WhiteboardDoc = {
    ...input,
    id: input.id ?? uid('wb'),
    updatedAt: now,
    version: 1,
    deletedAt: null,
  };
  await db.transaction('rw', [db.whiteboards, db.syncOutbox], async () => {
    await db.whiteboards.add(doc);
    await enqueueUpsert(
      'whiteboards',
      doc.id,
      doc as unknown as Record<string, unknown>,
      now,
      1
    );
  });
  await localSearchIndex.upsert({
    id: makeSearchDocId('whiteboards', doc.id),
    entityType: 'whiteboards',
    kind: 'whiteboard',
    title: doc.title,
    subtitle: `Smemo Lavagna · ${doc.course}`,
    body: `${doc.title} ${doc.course}`,
    section: 'lavagna',
    targetId: doc.id,
  });
  return doc;
}

export async function updateWhiteboard(
  id: string,
  patch: Partial<Pick<WhiteboardDoc, 'title' | 'course' | 'sceneJson' | 'localOnly'>>
): Promise<WhiteboardDoc | null> {
  const now = Date.now();
  let updated: WhiteboardDoc | null = null;
  await db.transaction('rw', [db.whiteboards, db.syncOutbox], async () => {
    const existing = await db.whiteboards.get(id);
    if (!existing || !isActiveRecord(existing)) return;
    const nextVersion = (existing.version ?? 0) + 1;
    updated = { ...existing, ...patch, updatedAt: now, version: nextVersion };
    await db.whiteboards.put(updated);
    await enqueueUpsert(
      'whiteboards',
      id,
      updated as unknown as Record<string, unknown>,
      now,
      nextVersion
    );
  });
  if (updated) {
    const wb = updated as WhiteboardDoc;
    await localSearchIndex.upsert({
      id: makeSearchDocId('whiteboards', wb.id),
      entityType: 'whiteboards',
      kind: 'whiteboard',
      title: wb.title,
      subtitle: `Smemo Lavagna · ${wb.course}`,
      body: `${wb.title} ${wb.course}`,
      section: 'lavagna',
      targetId: wb.id,
    });
  }
  return updated;
}

export async function deleteWhiteboard(id: string): Promise<boolean> {
  return softDeleteEntity('whiteboards', id);
}

// ---------------------------------------------------------------------------
// Quick Notes (Post-it)
// ---------------------------------------------------------------------------

export async function listActiveQuickNotes(): Promise<QuickNoteItem[]> {
  return (await db.quickNotes.orderBy('createdAt').reverse().toArray()).filter(isActiveRecord);
}

export async function createQuickNote(
  input: Omit<QuickNoteItem, 'id' | 'createdAt' | 'updatedAt' | 'version' | 'deletedAt'> & {
    id?: string;
  }
): Promise<QuickNoteItem> {
  const now = Date.now();
  const qn: QuickNoteItem = {
    ...input,
    id: input.id ?? uid('qn'),
    createdAt: now,
    updatedAt: now,
    version: 1,
    deletedAt: null,
  };
  await db.transaction('rw', [db.quickNotes, db.syncOutbox], async () => {
    await db.quickNotes.add(qn);
    await enqueueUpsert('quickNotes', qn.id, qn as unknown as Record<string, unknown>, now, 1);
  });
  return qn;
}

export async function updateQuickNote(
  id: string,
  patch: Partial<Pick<QuickNoteItem, 'text' | 'color' | 'done' | 'localOnly'>>
): Promise<QuickNoteItem | null> {
  const now = Date.now();
  let updated: QuickNoteItem | null = null;
  await db.transaction('rw', [db.quickNotes, db.syncOutbox], async () => {
    const existing = await db.quickNotes.get(id);
    if (!existing || !isActiveRecord(existing)) return;
    const nextVersion = (existing.version ?? 0) + 1;
    updated = { ...existing, ...patch, updatedAt: now, version: nextVersion };
    await db.quickNotes.put(updated);
    await enqueueUpsert(
      'quickNotes',
      id,
      updated as unknown as Record<string, unknown>,
      now,
      nextVersion
    );
  });
  return updated;
}

export async function deleteQuickNote(id: string): Promise<boolean> {
  return softDeleteEntity('quickNotes', id);
}

// ---------------------------------------------------------------------------
// Journal Entries / Scans / Editions / Custom Sections
// ---------------------------------------------------------------------------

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

export async function deleteJournalEntry(date: string): Promise<boolean> {
  return softDeleteEntity('journalEntries', date);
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

export async function upsertEdition(edition: SmemoEdition): Promise<SmemoEdition> {
  const now = Date.now();
  let saved!: SmemoEdition;
  await db.transaction('rw', [db.editions, db.syncOutbox], async () => {
    const existing = await db.editions.get(edition.year);
    const nextVersion = (existing?.version ?? 0) + 1;
    saved = {
      ...edition,
      updatedAt: now,
      version: nextVersion,
      deletedAt: null,
    };
    await db.editions.put(saved);
    await enqueueUpsert(
      'editions',
      String(saved.year),
      saved as unknown as Record<string, unknown>,
      now,
      nextVersion
    );
  });
  return saved;
}

export async function createCustomSection(
  input: Omit<CustomSectionDoc, 'id' | 'createdAt' | 'updatedAt' | 'version' | 'deletedAt'> & {
    id?: string;
  }
): Promise<CustomSectionDoc> {
  const now = Date.now();
  const doc: CustomSectionDoc = {
    ...input,
    id: input.id ?? uid('cs'),
    createdAt: now,
    updatedAt: now,
    version: 1,
    deletedAt: null,
  };
  await db.transaction('rw', [db.customSections, db.syncOutbox], async () => {
    await db.customSections.add(doc);
    await enqueueUpsert(
      'customSections',
      doc.id,
      doc as unknown as Record<string, unknown>,
      now,
      1
    );
  });
  return doc;
}

export async function updateCustomSection(
  id: string,
  patch: Partial<
    Pick<CustomSectionDoc, 'title' | 'emoji' | 'accentColor' | 'notesText' | 'checklistJson' | 'order'>
  >
): Promise<CustomSectionDoc | null> {
  const now = Date.now();
  let updated: CustomSectionDoc | null = null;
  await db.transaction('rw', [db.customSections, db.syncOutbox], async () => {
    const existing = await db.customSections.get(id);
    if (!existing || !isActiveRecord(existing)) return;
    const nextVersion = (existing.version ?? 0) + 1;
    updated = { ...existing, ...patch, updatedAt: now, version: nextVersion };
    await db.customSections.put(updated);
    await enqueueUpsert(
      'customSections',
      id,
      updated as unknown as Record<string, unknown>,
      now,
      nextVersion
    );
  });
  return updated;
}

export async function deleteCustomSection(id: string): Promise<boolean> {
  return softDeleteEntity('customSections', id);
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
