import { create, insert, insertMultiple, remove, search, type AnyOrama } from '@orama/orama';
import { isActiveRecord } from '@/core/db/database';
import type {
  CalendarEventItem,
  ExamItem,
  FlashcardItem,
  NotePage,
  WhiteboardDoc,
} from '@/core/db/types';
import type {
  SearchDocument,
  SearchIndexPort,
  SyncEntityTable,
} from '@/core/ports/ports';

const ORAMA_SCHEMA = {
  id: 'string',
  entityType: 'string',
  kind: 'string',
  title: 'string',
  subtitle: 'string',
  body: 'string',
  section: 'string',
  targetId: 'string',
} as const;

export function makeSearchDocId(entityType: SyncEntityTable, entityId: string): string {
  return `${entityType}:${entityId}`;
}

export interface SearchableWorkspaceSnapshot {
  notes: NotePage[];
  exams: ExamItem[];
  whiteboards: WhiteboardDoc[];
  events: CalendarEventItem[];
  flashcards: FlashcardItem[];
}

/**
 * Converts workspace entities into search documents, strictly excluding
 * any soft-deleted record (`deletedAt != null`).
 */
export function buildSearchDocuments(snapshot: SearchableWorkspaceSnapshot): SearchDocument[] {
  return [
    ...snapshot.notes.filter(isActiveRecord).map((n) => ({
      id: makeSearchDocId('notes', n.id),
      entityType: 'notes' as const,
      kind: 'note' as const,
      title: `${n.emoji} ${n.title}`,
      subtitle: `Smemo Note · ${n.course}`,
      body: `${n.title} ${n.course} ${n.plainText}`,
      section: 'appunti' as const,
      targetId: n.id,
    })),
    ...snapshot.exams.filter(isActiveRecord).map((e) => ({
      id: makeSearchDocId('exams', e.id),
      entityType: 'exams' as const,
      kind: 'exam' as const,
      title: e.name,
      subtitle: `Smemo Bacheca · ${e.professor || e.semester}`,
      body: `${e.name} ${e.professor} ${e.notes} ${e.semester}`,
      section: 'kanban' as const,
      targetId: e.id,
    })),
    ...snapshot.whiteboards.filter(isActiveRecord).map((w) => ({
      id: makeSearchDocId('whiteboards', w.id),
      entityType: 'whiteboards' as const,
      kind: 'whiteboard' as const,
      title: w.title,
      subtitle: `Smemo Lavagna · ${w.course}`,
      body: `${w.title} ${w.course}`,
      section: 'lavagna' as const,
      targetId: w.id,
    })),
    ...snapshot.events.filter(isActiveRecord).map((ev) => ({
      id: makeSearchDocId('calendarEvents', ev.id),
      entityType: 'calendarEvents' as const,
      kind: 'event' as const,
      title: ev.title,
      subtitle: `Smemo Calendario · ${ev.start}`,
      body: `${ev.title} ${ev.location} ${ev.description}`,
      section: 'calendario' as const,
      targetId: ev.id,
    })),
    ...snapshot.flashcards.filter(isActiveRecord).map((fc) => ({
      id: makeSearchDocId('flashcards', fc.id),
      entityType: 'flashcards' as const,
      kind: 'flashcard' as const,
      title: fc.front,
      subtitle: `Smemo Ripasso · ${fc.deck}`,
      body: `${fc.deck} ${fc.front} ${fc.back}`,
      section: 'flashcard' as const,
      targetId: fc.id,
    })),
  ];
}

/**
 * Default Orama implementation of `SearchIndexPort`.
 * Maintains an in-memory set of indexed IDs so removals on soft delete
 * are safe, idempotent, and immediate.
 */
export class OramaSearchAdapter implements SearchIndexPort {
  private oramaDb: AnyOrama | null = null;
  private indexedIds = new Set<string>();

  async indexAll(docs: SearchDocument[]): Promise<void> {
    const fresh = create({ schema: ORAMA_SCHEMA });
    if (docs.length > 0) {
      await insertMultiple(fresh, docs);
    }
    this.oramaDb = fresh;
    this.indexedIds = new Set(docs.map((d) => d.id));
  }

  async upsert(doc: SearchDocument): Promise<void> {
    if (!this.oramaDb) {
      await this.indexAll([doc]);
      return;
    }
    if (this.indexedIds.has(doc.id)) {
      await remove(this.oramaDb, doc.id);
      this.indexedIds.delete(doc.id);
    }
    await insert(this.oramaDb, doc);
    this.indexedIds.add(doc.id);
  }

  async removeByEntity(entityType: SyncEntityTable, entityId: string): Promise<void> {
    if (!this.oramaDb) return;
    const docId = makeSearchDocId(entityType, entityId);
    if (!this.indexedIds.has(docId)) return;
    await remove(this.oramaDb, docId);
    this.indexedIds.delete(docId);
  }

  async search(query: string, limit = 12): Promise<SearchDocument[]> {
    if (!this.oramaDb) return [];
    const term = query.trim();
    if (!term) return [];
    const found = await search(this.oramaDb, {
      term,
      limit,
      tolerance: 1,
    });
    return found.hits
      .map((h) => h.document as unknown as SearchDocument)
      .filter((doc) => this.indexedIds.has(doc.id));
  }

  hasEntity(entityType: SyncEntityTable, entityId: string): boolean {
    return this.indexedIds.has(makeSearchDocId(entityType, entityId));
  }
}

/**
 * Shared singleton instance used by both `workspaceService` (for immediate
 * soft-delete eviction) and `SmemoCommandPalette` (for Ctrl+K local search).
 */
export const localSearchIndex = new OramaSearchAdapter();
