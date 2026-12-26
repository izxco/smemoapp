import { Hono } from 'hono';
import { z } from 'zod';
import { pool } from '../db.js';
import type { AuthVariables } from '../auth.js';

export const SYNC_ENTITY_TABLES = [
  'notes',
  'exams',
  'whiteboards',
  'calendarEvents',
  'flashcards',
  'quickNotes',
  'journalEntries',
  'editions',
  'scannedPages',
  'customSections',
  'entityLinks',
] as const;

export type SyncEntityTable = (typeof SYNC_ENTITY_TABLES)[number];

const recordEnvelopeSchema = z.object({
  entityType: z.enum(SYNC_ENTITY_TABLES),
  entityId: z.string().min(1).max(200),
  operation: z.enum(['upsert', 'delete']),
  version: z.number().int().min(1),
  updatedAt: z.number().int().min(0),
  deletedAt: z.number().int().nullable().optional(),
  payload: z.record(z.unknown()).optional(),
});

const pushRequestSchema = z.object({
  cursor: z.number().int().min(0).default(0),
  records: z.array(recordEnvelopeSchema).max(500),
});

export type IncomingSyncRecord = z.infer<typeof recordEnvelopeSchema>;

export interface StoredSyncRecord extends IncomingSyncRecord {
  serverSeq: number;
}

/**
 * Strips inline binary `dataUrl` from `scannedPages` records defensively server-side too.
 */
export function stripInlineMedia(record: IncomingSyncRecord): Record<string, unknown> {
  const payload = record.payload ?? {};
  if (record.entityType !== 'scannedPages') return payload;
  const { dataUrl: _omitted, ...metadataOnly } = payload;
  return metadataOnly;
}

/**
 * Pure Last-Write-Wins (LWW) decision helper for v1 single-user multi-device sync.
 * Ordering is strictly based on record `version` (with `updatedAt` tie-breaker),
 * and every accepted write receives a monotonically increasing server `server_seq`.
 */
export function resolveLwwDecision(
  existing: Pick<StoredSyncRecord, 'version' | 'updatedAt'> | null,
  incoming: Pick<IncomingSyncRecord, 'version' | 'updatedAt'>
): 'accept' | 'conflict' {
  if (!existing) return 'accept';
  if (incoming.version > existing.version) return 'accept';
  if (incoming.version === existing.version && incoming.updatedAt >= existing.updatedAt) {
    return 'accept';
  }
  return 'conflict';
}

export const syncRoutes = new Hono<{ Variables: AuthVariables }>();

syncRoutes.post('/push', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = pushRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid sync push payload', details: parsed.error.flatten() }, 400);
  }

  const userId = c.get('userId');
  const accepted: Array<{ entityType: SyncEntityTable; entityId: string; serverSeq: number }> = [];
  const conflicts: StoredSyncRecord[] = [];
  let maxServerSeq = parsed.data.cursor;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const record of parsed.data.records) {
      const sanitizedPayload = stripInlineMedia(record);
      const existingRes = await client.query<{
        version: number;
        updated_at: string;
        deleted_at: string | null;
        operation: 'upsert' | 'delete';
        server_seq: string;
        payload: Record<string, unknown>;
      }>(
        `SELECT version, updated_at, deleted_at, operation, server_seq, payload
         FROM sync_records
         WHERE user_id = $1 AND entity_type = $2 AND entity_id = $3
         FOR UPDATE`,
        [userId, record.entityType, record.entityId]
      );

      const existingRow = existingRes.rows[0] ?? null;
      const decision = resolveLwwDecision(
        existingRow
          ? { version: existingRow.version, updatedAt: Number(existingRow.updated_at) }
          : null,
        { version: record.version, updatedAt: record.updatedAt }
      );

      if (decision === 'conflict' && existingRow) {
        conflicts.push({
          entityType: record.entityType,
          entityId: record.entityId,
          operation: existingRow.operation,
          version: existingRow.version,
          updatedAt: Number(existingRow.updated_at),
          deletedAt: existingRow.deleted_at ? Number(existingRow.deleted_at) : null,
          serverSeq: Number(existingRow.server_seq),
          payload: existingRow.payload,
        });
        maxServerSeq = Math.max(maxServerSeq, Number(existingRow.server_seq));
        continue;
      }

      const upsertRes = await client.query<{ server_seq: string }>(
        `INSERT INTO sync_records
           (user_id, entity_type, entity_id, operation, version, updated_at, deleted_at, server_seq, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7, nextval('sync_server_seq'), $8::jsonb)
         ON CONFLICT (user_id, entity_type, entity_id)
         DO UPDATE SET
           operation = EXCLUDED.operation,
           version = EXCLUDED.version,
           updated_at = EXCLUDED.updated_at,
           deleted_at = EXCLUDED.deleted_at,
           server_seq = nextval('sync_server_seq'),
           payload = EXCLUDED.payload
         RETURNING server_seq`,
        [
          userId,
          record.entityType,
          record.entityId,
          record.operation,
          record.version,
          record.updatedAt,
          record.deletedAt ?? null,
          JSON.stringify(sanitizedPayload),
        ]
      );

      const assignedSeq = Number(upsertRes.rows[0].server_seq);
      accepted.push({
        entityType: record.entityType,
        entityId: record.entityId,
        serverSeq: assignedSeq,
      });
      maxServerSeq = Math.max(maxServerSeq, assignedSeq);
    }

    await client.query('COMMIT');
    return c.json({ serverSeq: maxServerSeq, accepted, conflicts });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[sync/push] error:', err);
    return c.json({ error: 'Sync push failed' }, 500);
  } finally {
    client.release();
  }
});

syncRoutes.get('/pull', async (c) => {
  const userId = c.get('userId');
  const rawCursor = Number(c.req.query('cursor') ?? '0');
  const rawLimit = Number(c.req.query('limit') ?? '200');
  const cursor = Number.isFinite(rawCursor) && rawCursor >= 0 ? Math.floor(rawCursor) : 0;
  const limit = Number.isFinite(rawLimit) ? Math.min(500, Math.max(1, Math.floor(rawLimit))) : 200;

  const res = await pool.query<{
    entity_type: SyncEntityTable;
    entity_id: string;
    operation: 'upsert' | 'delete';
    version: number;
    updated_at: string;
    deleted_at: string | null;
    server_seq: string;
    payload: Record<string, unknown>;
  }>(
    `SELECT entity_type, entity_id, operation, version, updated_at, deleted_at, server_seq, payload
     FROM sync_records
     WHERE user_id = $1 AND server_seq > $2
     ORDER BY server_seq ASC
     LIMIT $3`,
    [userId, cursor, limit + 1]
  );

  const hasMore = res.rows.length > limit;
  const page = hasMore ? res.rows.slice(0, limit) : res.rows;
  const records: StoredSyncRecord[] = page.map((row) => ({
    entityType: row.entity_type,
    entityId: row.entity_id,
    operation: row.operation,
    version: row.version,
    updatedAt: Number(row.updated_at),
    deletedAt: row.deleted_at ? Number(row.deleted_at) : null,
    serverSeq: Number(row.server_seq),
    payload: row.payload,
  }));

  const serverSeq = records.length > 0 ? records[records.length - 1].serverSeq : cursor;
  return c.json({ serverSeq, hasMore, records });
});
