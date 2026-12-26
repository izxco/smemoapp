import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, isActiveRecord, setSetting } from '@/core/db/database';
import { clearWorkspaceData } from '@/core/db/seed';
import { localSearchIndex } from '@/core/domain/searchService';
import {
  createNote,
  listActiveNotes,
  refreshSearchIndexFromDb,
  saveScannedPage,
  updateNote,
} from '@/core/domain/workspaceService';
import type { SyncPort, SyncPullResponse, SyncPushResponse } from '@/core/ports/ports';
import { getSyncStatusSnapshot, runSyncCycle } from './syncEngine';

describe('syncEngine (RestSyncAdapter orchestration, Pro gating, localOnly & conflict copies)', () => {
  beforeEach(async () => {
    await clearWorkspaceData();
    await db.settings.clear();
    await db.syncState.clear();
    await localSearchIndex.indexAll([]);
  });

  it('salta il sync se il piano è Base (zero chiamate di rete)', async () => {
    await setSetting('planTier', 'base');
    const mockPort: SyncPort = {
      push: vi.fn(),
      pull: vi.fn(),
    };

    const result = await runSyncCycle({ syncPort: mockPort });
    expect(result).toEqual({ status: 'skipped', reason: 'plan_base' });
    expect(mockPort.push).not.toHaveBeenCalled();
    expect(mockPort.pull).not.toHaveBeenCalled();
  });

  it('esegue push e pull paginato, svuota syncOutbox e salva lastServerSeq', async () => {
    await setSetting('planTier', 'pro');
    await createNote({ id: 'n-local', title: 'Locale', plainText: 'Testo locale' });

    const pushMock = vi.fn(async (): Promise<SyncPushResponse> => ({
      serverSeq: 5,
      accepted: [{ entityType: 'notes', entityId: 'n-local', serverSeq: 5 }],
      conflicts: [],
    }));

    const pullMock = vi
      .fn<(cursor: number, limit?: number) => Promise<SyncPullResponse>>()
      .mockResolvedValueOnce({
        serverSeq: 6,
        hasMore: true,
        records: [
          {
            entityType: 'notes',
            entityId: 'n-rem-1',
            operation: 'upsert',
            version: 1,
            updatedAt: 2000,
            deletedAt: null,
            serverSeq: 6,
            payload: {
              id: 'n-rem-1',
              title: 'Nota Remota 1',
              emoji: '📘',
              course: 'Storia',
              blocksJson: '[]',
              plainText: 'Contenuto remoto uno',
              pinned: false,
              createdAt: 2000,
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        serverSeq: 7,
        hasMore: false,
        records: [
          {
            entityType: 'notes',
            entityId: 'n-rem-2',
            operation: 'upsert',
            version: 1,
            updatedAt: 3000,
            deletedAt: null,
            serverSeq: 7,
            payload: {
              id: 'n-rem-2',
              title: 'Nota Remota 2',
              emoji: '⚡',
              course: 'Fisica',
              blocksJson: '[]',
              plainText: 'Contenuto remoto due',
              pinned: false,
              createdAt: 3000,
            },
          },
        ],
      });

    const result = await runSyncCycle({ syncPort: { push: pushMock, pull: pullMock } });
    expect(result.status).toBe('ok');
    if (result.status === 'ok') {
      expect(result.pushed).toBe(1);
      expect(result.pulled).toBe(2);
      expect(result.lastServerSeq).toBe(7);
    }

    expect(await db.syncOutbox.count()).toBe(0);
    const status = await getSyncStatusSnapshot();
    expect(status.lastServerSeq).toBe(7);
    expect(status.lastSyncAt).toBeTypeOf('number');

    const activeNotes = await listActiveNotes();
    expect(activeNotes.map((n) => n.id).sort()).toEqual(['n-local', 'n-rem-1', 'n-rem-2']);
  });

  it('crea una copia di conflitto su notes invece di sovrascrivere le modifiche locali', async () => {
    await setSetting('planTier', 'pro');
    await createNote({
      id: 'n-shared',
      title: 'Tesi Capitolo 1',
      plainText: 'Versione modificata su laptop',
    });
    await updateNote('n-shared', { plainText: 'Versione modificata su laptop v2' });

    const mockPort: SyncPort = {
      push: vi.fn(async (): Promise<SyncPushResponse> => ({
        serverSeq: 10,
        accepted: [],
        conflicts: [
          {
            entityType: 'notes',
            entityId: 'n-shared',
            operation: 'upsert',
            version: 5,
            updatedAt: 99999,
            deletedAt: null,
            serverSeq: 10,
            payload: {
              id: 'n-shared',
              title: 'Tesi Capitolo 1',
              emoji: '💡',
              course: 'Tesi',
              blocksJson: '[]',
              plainText: 'Versione vincente dal telefono',
              pinned: false,
              createdAt: 1000,
            },
          },
        ],
      })),
      pull: vi.fn(async (): Promise<SyncPullResponse> => ({
        serverSeq: 10,
        hasMore: false,
        records: [],
      })),
    };

    const result = await runSyncCycle({
      syncPort: mockPort,
      deviceLabel: 'laptop',
    });

    expect(result.status).toBe('ok');
    if (result.status === 'ok') {
      expect(result.conflictsResolved).toBe(1);
      expect(result.conflictCopiesCreated).toBe(1);
    }

    const remoteWinner = await db.notes.get('n-shared');
    expect(remoteWinner?.plainText).toBe('Versione vincente dal telefono');
    expect(remoteWinner?.version).toBe(5);

    const allNotes = await listActiveNotes();
    const conflictCopy = allNotes.find((n) => n.id !== 'n-shared');
    expect(conflictCopy?.title).toBe('Tesi Capitolo 1 (conflitto laptop)');
    expect(conflictCopy?.plainText).toBe('Versione modificata su laptop v2');

    // La copia di conflitto deve essere in coda per il prossimo push
    const pending = await db.syncOutbox.toArray();
    expect(pending.some((p) => p.entityId === conflictCopy?.id && p.operation === 'upsert')).toBe(
      true
    );
  });

  it('non sovrascrive record localOnly su pull ed elimina da Orama i soft delete remoti', async () => {
    await setSetting('planTier', 'pro');
    await createNote({
      id: 'n-secret',
      title: 'Privata',
      plainText: 'Non toccare',
      localOnly: true,
    });
    await createNote({
      id: 'n-victim',
      title: 'Da eliminare da remoto',
      plainText: 'ParolaRemotaEliminata',
    });
    await db.syncOutbox.clear(); // simula stato già allineato
    await refreshSearchIndexFromDb();
    expect(localSearchIndex.hasEntity('notes', 'n-victim')).toBe(true);

    const mockPort: SyncPort = {
      push: vi.fn(),
      pull: vi.fn(async (): Promise<SyncPullResponse> => ({
        serverSeq: 20,
        hasMore: false,
        records: [
          {
            entityType: 'notes',
            entityId: 'n-secret',
            operation: 'upsert',
            version: 9,
            updatedAt: 9000,
            payload: {
              id: 'n-secret',
              title: 'Sovrascritta',
              plainText: 'Non deve vincere',
            },
          },
          {
            entityType: 'notes',
            entityId: 'n-victim',
            operation: 'delete',
            version: 3,
            updatedAt: 8000,
            deletedAt: 8000,
          },
        ],
      })),
    };

    await runSyncCycle({ syncPort: mockPort });

    expect((await db.notes.get('n-secret'))?.plainText).toBe('Non toccare');
    const victim = await db.notes.get('n-victim');
    expect(victim && isActiveRecord(victim)).toBe(false);
    expect(localSearchIndex.hasEntity('notes', 'n-victim')).toBe(false);
  });

  it('preserva il dataUrl locale di scannedPages quando il server invia solo metadata', async () => {
    await setSetting('planTier', 'pro');
    await saveScannedPage({
      id: 'scan-keep',
      date: '2026-12-26',
      editionYear: 2027,
      title: 'Appunto Carta',
      dataUrl: 'data:image/webp;base64,LOCAL_CACHE',
      remoteObjectKey: 'scans/u1/scan-keep.webp',
      mimeType: 'image/webp',
      width: 800,
      height: 1200,
      byteSize: 15000,
      filter: 'clean',
      createdAt: 1000,
    });
    await db.syncOutbox.clear();

    const mockPort: SyncPort = {
      push: vi.fn(),
      pull: vi.fn(async (): Promise<SyncPullResponse> => ({
        serverSeq: 30,
        hasMore: false,
        records: [
          {
            entityType: 'scannedPages',
            entityId: 'scan-keep',
            operation: 'upsert',
            version: 2,
            updatedAt: 5000,
            payload: {
              id: 'scan-keep',
              title: 'Appunto Carta Aggiornato',
              remoteObjectKey: 'scans/u1/scan-keep.webp',
            },
          },
        ],
      })),
    };

    await runSyncCycle({ syncPort: mockPort });
    const updated = await db.scannedPages.get('scan-keep');
    expect(updated?.title).toBe('Appunto Carta Aggiornato');
    expect(updated?.dataUrl).toBe('data:image/webp;base64,LOCAL_CACHE');
  });
});
