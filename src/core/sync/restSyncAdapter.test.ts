import { describe, expect, it, vi } from 'vitest';
import {
  RestSyncAdapter,
  buildConflictCopyTitle,
  sanitizeRecordForSync,
} from './restSyncAdapter';

describe('RestSyncAdapter (anti-lock-in REST SyncPort)', () => {
  it('rimuove dataUrl dalle scannedPages prima della serializzazione JSON', () => {
    const sanitized = sanitizeRecordForSync({
      entityType: 'scannedPages',
      entityId: 's1',
      operation: 'upsert',
      version: 1,
      updatedAt: 1000,
      payload: {
        id: 's1',
        dataUrl: 'data:image/jpeg;base64,HUGE',
        remoteObjectKey: 'scans/u1/s1.jpg',
      },
    });
    expect(sanitized.payload?.dataUrl).toBeUndefined();
    expect(sanitized.payload?.remoteObjectKey).toBe('scans/u1/s1.jpg');
  });

  it('invia token Bearer e cursor su push/pull tramite fetch standard', async () => {
    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/sync/push')) {
        return new Response(
          JSON.stringify({
            serverSeq: 12,
            accepted: [{ entityType: 'notes', entityId: 'n1', serverSeq: 12 }],
            conflicts: [],
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({ serverSeq: 15, hasMore: false, records: [] }),
        { status: 200 }
      );
    });

    const adapter = new RestSyncAdapter({
      baseUrl: 'https://api.smemo.it/',
      getAccessToken: async () => 'jwt-test-token',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const pushRes = await adapter.push({
      cursor: 10,
      records: [
        {
          entityType: 'scannedPages',
          entityId: 's1',
          operation: 'upsert',
          version: 1,
          updatedAt: 1000,
          payload: { id: 's1', dataUrl: 'should-strip', remoteObjectKey: 'scans/u1/s1.webp' },
        },
      ],
    });
    expect(pushRes.serverSeq).toBe(12);

    const [pushUrl, pushInit] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(pushUrl).toBe('https://api.smemo.it/sync/push');
    expect((pushInit.headers as Record<string, string>).Authorization).toBe(
      'Bearer jwt-test-token'
    );
    const parsedBody = JSON.parse(String(pushInit.body));
    expect(parsedBody.records[0].payload.dataUrl).toBeUndefined();

    const pullRes = await adapter.pull(12, 50);
    expect(pullRes.serverSeq).toBe(15);
    expect(mockFetch.mock.calls[1][0]).toBe('https://api.smemo.it/sync/pull?cursor=12&limit=50');
  });

  it('genera titoli chiari per le copie di conflitto', () => {
    expect(buildConflictCopyTitle('Appunti Storia', 'iPhone')).toBe(
      'Appunti Storia (conflitto iPhone)'
    );
  });
});
