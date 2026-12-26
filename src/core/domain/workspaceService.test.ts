import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { SmemoDB, db, isActiveRecord } from '@/core/db/database';
import { clearWorkspaceData } from '@/core/db/seed';
import { localSearchIndex } from './searchService';
import {
  createCalendarEvent,
  createExam,
  createFlashcard,
  createNote,
  createWhiteboard,
  deleteCalendarEvent,
  deleteExam,
  deleteNote,
  extractWikiLinks,
  getLinksForEntity,
  linkEntities,
  listActiveNotes,
  listLinkableTargets,
  refreshSearchIndexFromDb,
  saveScannedPage,
  searchWorkspace,
  setEntityLocalOnly,
  softDeleteEntity,
  unlinkEntityLink,
  updateNote,
} from './workspaceService';

describe('workspaceService (Domain Layer, Dexie v6 Outbox, Soft Delete & Orama)', () => {
  beforeEach(async () => {
    await clearWorkspaceData();
    await db.settings.clear();
    await localSearchIndex.indexAll([]);
  });

  it('crea e aggiorna note incrementando version e scrivendo in syncOutbox', async () => {
    const note = await createNote({
      id: 'n-test',
      title: 'Analisi 1',
      course: 'Matematica',
      plainText: 'Teorema di Rolle e Lagrange',
    });

    expect(note.version).toBe(1);
    expect(note.deletedAt).toBeNull();

    const updated = await updateNote('n-test', {
      title: 'Analisi 1 - Ripasso',
      plainText: 'Teorema di Rolle, Lagrange e Cauchy',
    });

    expect(updated?.version).toBe(2);
    const outbox = await db.syncOutbox.toArray();
    expect(outbox).toHaveLength(2);
    expect(outbox[0].operation).toBe('upsert');
    expect(outbox[0].version).toBe(1);
    expect(outbox[1].version).toBe(2);
  });

  it('esclude record localOnly dalla syncOutbox e pulisce la coda quando attivato', async () => {
    await createNote({
      id: 'n-private',
      title: 'Diario Segreto',
      plainText: 'Solo sul mio dispositivo',
      localOnly: true,
    });
    expect(await db.syncOutbox.count()).toBe(0);

    await createNote({
      id: 'n-public',
      title: 'Appunti pubblici',
      plainText: 'Sincronizzabili',
    });
    expect(await db.syncOutbox.count()).toBe(1);

    await setEntityLocalOnly('notes', 'n-public', true);
    expect(await db.syncOutbox.count()).toBe(0);

    const saved = await db.notes.get('n-public');
    expect(saved?.localOnly).toBe(true);
  });

  it('rimuove dataUrl binario dal payload syncOutbox di scannedPages mantenendo remoteObjectKey', async () => {
    await saveScannedPage({
      id: 'scan-1',
      date: '2026-12-26',
      editionYear: 2027,
      title: 'Lavagna Fisica',
      dataUrl: 'data:image/webp;base64,AAAABBBBCCCCDDDD',
      remoteObjectKey: 'scans/user-1/scan-1.webp',
      mimeType: 'image/webp',
      width: 1000,
      height: 1400,
      byteSize: 42000,
      filter: 'clean',
      createdAt: 1000,
    });

    const outbox = await db.syncOutbox.toArray();
    expect(outbox).toHaveLength(1);
    const payload = JSON.parse(outbox[0].payloadJson ?? '{}') as Record<string, unknown>;
    expect(payload.dataUrl).toBeUndefined();
    expect(payload.remoteObjectKey).toBe('scans/user-1/scan-1.webp');
  });

  it('imposta deletedAt, esclude il record dalle liste e lo rimuove immediatamente da Orama', async () => {
    await createNote({
      id: 'n-keep',
      title: 'Fisica Quantistica',
      plainText: 'Equazione di Schrodinger',
    });
    await createNote({
      id: 'n-del',
      title: 'Nota Fantasma',
      plainText: 'UnicornoEliminabile',
    });
    await createCalendarEvent({
      id: 'ev-del',
      title: 'Lezione Eliminabile',
      start: '2026-12-27 10:00',
      end: '2026-12-27 12:00',
      category: 'lezione',
      location: 'Aula 1',
      description: 'Test',
    });
    await createFlashcard({
      id: 'fc-del',
      deck: 'Fisica',
      front: 'PrincipioEliminabile',
      back: 'Risposta',
      cardJson: '{}',
      dueAt: Date.now(),
    });

    // Verifica che prima della cancellazione sia presente in Orama
    await refreshSearchIndexFromDb();
    expect(localSearchIndex.hasEntity('notes', 'n-del')).toBe(true);
    expect((await localSearchIndex.search('UnicornoEliminabile')).length).toBe(1);

    // Soft delete nota
    const removed = await deleteNote('n-del');
    expect(removed).toBe(true);

    // Record ancora nel DB con deletedAt valorizzato (tombstone per sync)
    const raw = await db.notes.get('n-del');
    expect(raw?.deletedAt).toBeTypeOf('number');
    expect(isActiveRecord(raw!)).toBe(false);

    // Sparito dalle liste UI e immediatamente rimosso da Orama (senza attendere rebuild)
    const active = await listActiveNotes();
    expect(active.map((n) => n.id)).toEqual(['n-keep']);
    expect(localSearchIndex.hasEntity('notes', 'n-del')).toBe(false);
    expect((await localSearchIndex.search('UnicornoEliminabile')).length).toBe(0);

    // Soft delete anche su evento e flashcard -> esclusi da searchWorkspace
    await softDeleteEntity('calendarEvents', 'ev-del');
    await softDeleteEntity('flashcards', 'fc-del');
    expect((await searchWorkspace('Lezione Eliminabile')).length).toBe(0);
    expect((await searchWorkspace('PrincipioEliminabile')).length).toBe(0);

    // Verifica che syncOutbox contenga gli eventi 'delete'
    const outbox = await db.syncOutbox.toArray();
    expect(outbox.some((o) => o.entityId === 'n-del' && o.operation === 'delete')).toBe(true);
  });

  it('estrae wiki-link [[Titolo]] e mantiene entityLinks puliti su soft delete', async () => {
    expect(extractWikiLinks('Collega [[Algebra Lineare]] e [[algebra lineare]] e [[Geometria]]')).toEqual([
      'Algebra Lineare',
      'Geometria',
    ]);

    await createNote({ id: 'n-a', title: 'Algebra Lineare', plainText: 'Matrici' });
    await createNote({
      id: 'n-b',
      title: 'Reti Neurali',
      plainText: 'Usa concetti di [[Algebra Lineare]]',
    });

    const links = await db.entityLinks.toArray();
    expect(links).toHaveLength(1);
    expect(links[0].sourceId).toBe('n-b');
    expect(links[0].targetId).toBe('n-a');

    await deleteNote('n-a');
    expect(await db.entityLinks.count()).toBe(0);
  });

  it('collega bidirezionalmente tutti i moduli via linkEntities e listLinkableTargets (@ tag)', async () => {
    const note = await createNote({
      id: 'n-hub',
      title: 'Appunti Analisi',
      plainText: 'Preparazione orale',
    });
    const exam = await createExam({
      id: 'ex-hub',
      name: 'Esame Analisi 1',
      professor: 'Rossi',
      cfu: 9,
      semester: '1° Sem',
      status: 'studying',
      grade: null,
      cumLaude: false,
      examDate: '2027-01-20',
      priority: 'high',
      notes: '',
      order: 0,
    });
    const ev = await createCalendarEvent({
      id: 'ev-hub',
      title: 'Appello Analisi 1',
      start: '2027-01-20 09:00',
      end: '2027-01-20 12:00',
      category: 'appello',
      location: 'Aula Magna',
      description: '',
    });
    const wb = await createWhiteboard({
      id: 'wb-hub',
      title: 'Schema Derivate',
      course: 'Analisi',
      sceneJson: '{}',
    });

    // Collega Nota -> Obiettivo, Evento e Lavagna (deduplica link inversi)
    await linkEntities('notes', note.id, 'exams', exam.id, exam.name);
    await linkEntities('exams', exam.id, 'notes', note.id, note.title); // duplicato inverso: non raddoppia
    await linkEntities('notes', note.id, 'calendarEvents', ev.id, ev.title);
    await linkEntities('notes', note.id, 'whiteboards', wb.id, wb.title);

    const noteLinks = await getLinksForEntity('notes', note.id);
    expect(noteLinks).toHaveLength(3);
    expect(noteLinks.every((l) => l.direction === 'out')).toBe(true);

    // Vice versa: dall'esame si vede subito la nota come backlink 'in'
    const examLinks = await getLinksForEntity('exams', exam.id);
    expect(examLinks).toHaveLength(1);
    expect(examLinks[0].direction).toBe('in');
    expect(examLinks[0].target.entityType).toBe('notes');
    expect(examLinks[0].target.title).toBe('Appunti Analisi');

    // Catalogo @ picker esclude l'entità corrente e trova gli altri moduli
    const targets = await listLinkableTargets('Analisi', {
      entityType: 'notes',
      entityId: note.id,
    });
    expect(targets.map((t) => t.entityType).sort()).toEqual([
      'calendarEvents',
      'exams',
      'whiteboards',
    ]);

    // Soft-delete dell'evento rimuove subito il collegamento dalla nota
    await deleteCalendarEvent(ev.id);
    expect(await getLinksForEntity('notes', note.id)).toHaveLength(2);

    // Unlink manuale rimuove il collegamento da entrambi i lati
    const wbLink = (await getLinksForEntity('notes', note.id)).find(
      (l) => l.target.entityType === 'whiteboards'
    );
    expect(wbLink).toBeDefined();
    await unlinkEntityLink(wbLink!.linkId);
    expect(await getLinksForEntity('notes', note.id)).toHaveLength(1);
    expect(await getLinksForEntity('whiteboards', wb.id)).toHaveLength(0);

    // Eliminazione dell'esame pulisce anche l'ultimo backlink e accoda 'delete' in outbox
    await deleteExam(exam.id);
    expect(await getLinksForEntity('notes', note.id)).toHaveLength(0);
    const outbox = await db.syncOutbox.toArray();
    expect(outbox.some((o) => o.entityType === 'entityLinks' && o.operation === 'upsert')).toBe(
      true
    );
    expect(outbox.some((o) => o.entityType === 'exams' && o.operation === 'delete')).toBe(true);
  });

  it('migra correttamente un database legacy Dexie v5 alla v6 senza perdita dati', async () => {
    const tempName = `SmemoLegacyUpgradeTest_${Date.now()}`;
    const legacyDb = new Dexie(tempName);
    legacyDb.version(5).stores({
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
    await legacyDb.open();
    await legacyDb.table('notes').add({
      id: 'legacy-note',
      title: 'Vecchia Nota',
      emoji: '📘',
      course: 'Storia',
      blocksJson: '[]',
      plainText: 'Contenuto v5',
      pinned: false,
      createdAt: 1000,
      updatedAt: 2000,
    });
    await legacyDb.table('calendarEvents').add({
      id: 'legacy-ev',
      title: 'Esame v5',
      start: '2026-06-15 09:00',
      end: '2026-06-15 11:00',
      category: 'appello',
      location: 'Aula B',
      description: 'Legacy event without updatedAt',
    });
    await legacyDb.table('quickNotes').add({
      id: 'legacy-qn',
      text: 'Post-it v5',
      color: 'yellow',
      done: false,
      createdAt: 5000,
    });
    legacyDb.close();

    // Apre lo stesso DB con SmemoDB (schema v6) ed esegue realmente l'upgrade v5 -> v6
    const upgraded = new SmemoDB(tempName);
    await upgraded.open();
    try {
      expect(upgraded.verno).toBe(6);
      const note = await upgraded.notes.get('legacy-note');
      const ev = await upgraded.calendarEvents.get('legacy-ev');
      const qn = await upgraded.quickNotes.get('legacy-qn');

      expect(note?.title).toBe('Vecchia Nota');
      expect(note?.updatedAt).toBe(2000);
      expect(note?.version).toBe(1);
      expect(note?.deletedAt).toBeNull();

      expect(ev?.title).toBe('Esame v5');
      expect(ev?.updatedAt).toBeTypeOf('number');
      expect(ev?.version).toBe(1);
      expect(ev?.deletedAt).toBeNull();

      expect(qn?.text).toBe('Post-it v5');
      expect(qn?.updatedAt).toBe(5000);
      expect(qn?.version).toBe(1);
      expect(qn?.deletedAt).toBeNull();

      const tableNames = upgraded.tables.map((t) => t.name);
      expect(tableNames).toContain('syncOutbox');
      expect(tableNames).toContain('syncState');
      expect(tableNames).toContain('entityLinks');
    } finally {
      upgraded.close();
      await Dexie.delete(tempName);
    }
  });
});
