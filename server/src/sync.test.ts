import { describe, expect, it } from 'vitest';
import {
  buildScopedObjectKey,
  isObjectKeyOwnedByUser,
} from './adapters/s3MediaAdapter.js';
import { resolveLwwDecision, stripInlineMedia } from './routes/sync.js';

describe('Smemo server core contracts (no Docker required)', () => {
  it('risolve i conflitti LWW usando version e updatedAt come tie-breaker', () => {
    expect(resolveLwwDecision(null, { version: 1, updatedAt: 1000 })).toBe('accept');
    expect(
      resolveLwwDecision({ version: 2, updatedAt: 1000 }, { version: 3, updatedAt: 500 })
    ).toBe('accept');
    expect(
      resolveLwwDecision({ version: 2, updatedAt: 1000 }, { version: 2, updatedAt: 1200 })
    ).toBe('accept');
    expect(
      resolveLwwDecision({ version: 3, updatedAt: 1000 }, { version: 2, updatedAt: 9999 })
    ).toBe('conflict');
    expect(
      resolveLwwDecision({ version: 2, updatedAt: 2000 }, { version: 2, updatedAt: 1500 })
    ).toBe('conflict');
  });

  it('rimuove dataUrl inline lato server per scannedPages', () => {
    const cleaned = stripInlineMedia({
      entityType: 'scannedPages',
      entityId: 'scan-1',
      operation: 'upsert',
      version: 1,
      updatedAt: 1000,
      payload: {
        id: 'scan-1',
        title: 'Lavagna',
        dataUrl: 'data:image/webp;base64,INLINE',
        remoteObjectKey: 'scans/u1/scan-1.webp',
      },
    });
    expect(cleaned.dataUrl).toBeUndefined();
    expect(cleaned.remoteObjectKey).toBe('scans/u1/scan-1.webp');
  });

  it('isola le chiavi S3 per utente e blocca path traversal', () => {
    const key = buildScopedObjectKey('user-123', 'scan-abc', 'image/webp');
    expect(key).toBe('scans/user-123/scan-abc.webp');
    expect(isObjectKeyOwnedByUser('user-123', key)).toBe(true);
    expect(isObjectKeyOwnedByUser('user-999', key)).toBe(false);
    expect(isObjectKeyOwnedByUser('user-123', 'scans/user-123/../user-999/secret.jpg')).toBe(
      false
    );
  });
});
