import type {
  SyncPort,
  SyncPullResponse,
  SyncPushRequest,
  SyncPushResponse,
  SyncRecordEnvelope,
} from '@/core/ports/ports';

export interface RestSyncAdapterConfig {
  baseUrl: string;
  getAccessToken: () => Promise<string | null>;
  fetchImpl?: typeof fetch;
  /** Default `'include'` so `better-auth` HTTP-only cookies work seamlessly alongside Bearer tokens. */
  credentials?: RequestCredentials;
}

/**
 * Strips inline binary `dataUrl` from `scannedPages` records before sending JSON over the wire.
 * Binaries are uploaded separately via `MediaStoragePort` (S3-compatible) and linked by `remoteObjectKey`.
 */
export function sanitizeRecordForSync(record: SyncRecordEnvelope): SyncRecordEnvelope {
  if (record.entityType !== 'scannedPages' || !record.payload) return record;
  const { dataUrl: _omitted, ...rest } = record.payload;
  return {
    ...record,
    payload: rest,
  };
}

/**
 * Zero-SDK, vendor-neutral REST adapter implementing `SyncPort` using standard `fetch`.
 * Works with any backend adhering to `docs/openapi-sync-contract.md`.
 */
export class RestSyncAdapter implements SyncPort {
  private readonly baseUrl: string;
  private readonly getAccessToken: () => Promise<string | null>;
  private readonly fetchImpl: typeof fetch;
  private readonly credentials: RequestCredentials;

  constructor(config: RestSyncAdapterConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.getAccessToken = config.getAccessToken;
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.credentials = config.credentials ?? 'include';
  }

  private async buildHeaders(): Promise<Record<string, string>> {
    const token = await this.getAccessToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async push(request: SyncPushRequest): Promise<SyncPushResponse> {
    const sanitized: SyncPushRequest = {
      cursor: request.cursor,
      records: request.records.map(sanitizeRecordForSync),
    };
    const res = await this.fetchImpl(`${this.baseUrl}/sync/push`, {
      method: 'POST',
      credentials: this.credentials,
      headers: await this.buildHeaders(),
      body: JSON.stringify(sanitized),
    });
    if (!res.ok) {
      throw new Error(`Sync push failed with HTTP ${res.status}`);
    }
    return (await res.json()) as SyncPushResponse;
  }

  async pull(cursor: number, limit = 200): Promise<SyncPullResponse> {
    const url = `${this.baseUrl}/sync/pull?cursor=${encodeURIComponent(String(cursor))}&limit=${encodeURIComponent(String(limit))}`;
    const res = await this.fetchImpl(url, {
      method: 'GET',
      credentials: this.credentials,
      headers: await this.buildHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Sync pull failed with HTTP ${res.status}`);
    }
    return (await res.json()) as SyncPullResponse;
  }
}

/**
 * Conflict-copy helper for rich documents (`notes` and `whiteboards`) under LWW v1.
 * Ensures concurrent edits across devices never silently overwrite user content.
 */
export function buildConflictCopyTitle(originalTitle: string, deviceLabel = 'dispositivo'): string {
  const base = originalTitle.trim() || 'Senza titolo';
  return `${base} (conflitto ${deviceLabel})`;
}
