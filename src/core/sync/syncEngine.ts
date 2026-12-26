import { db, getSetting, setSetting } from '@/core/db/database';
import type { NotePage, SyncEntityTable, SyncOutboxEntry, WhiteboardDoc } from '@/core/db/types';
import { refreshSearchIndexFromDb } from '@/core/domain/workspaceService';
import type { SyncPort, SyncRecordEnvelope } from '@/core/ports/ports';
import { parsePlanTier } from '@/shared/data/plans';
import { uid } from '@/shared/lib/utils';
import { RestSyncAdapter, buildConflictCopyTitle } from './restSyncAdapter';

export const SYNC_SETTING_KEYS = {
  serverUrl: 'syncServerUrl',
  accessToken: 'syncAccessToken',
  lastServerSeq: 'lastServerSeq',
  lastSyncAt: 'lastSyncAt',
} as const;

export interface SyncConfig {
  serverUrl: string;
  accessToken: string;
}

export interface SyncStatusSnapshot {
  pendingCount: number;
  lastServerSeq: number;
  lastSyncAt: number | null;
}

export type SyncCycleResult =
  | {
      status: 'skipped';
      reason: 'plan_base' | 'no_server';
    }
  | {
      status: 'ok';
      pushed: number;
      pulled: number;
      conflictsResolved: number;
      conflictCopiesCreated: number;
      lastServerSeq: number;
      lastSyncAt: number;
    };

export async function getSyncConfig(): Promise<SyncConfig> {
  const [serverUrl, accessToken] = await Promise.all([
    getSetting(SYNC_SETTING_KEYS.serverUrl, ''),
    getSetting(SYNC_SETTING_KEYS.accessToken, ''),
  ]);
  return { serverUrl: serverUrl.trim(), accessToken: accessToken.trim() };
}

export async function saveSyncConfig(config: SyncConfig): Promise<void> {
  await Promise.all([
    setSetting(SYNC_SETTING_KEYS.serverUrl, config.serverUrl.trim().replace(/\/+$/, '')),
    setSetting(SYNC_SETTING_KEYS.accessToken, config.accessToken.trim()),
  ]);
}

export async function getSyncStatusSnapshot(): Promise<SyncStatusSnapshot> {
  const [pendingCount, seqRow, syncAtRow] = await Promise.all([
    db.syncOutbox.count(),
    db.syncState.get(SYNC_SETTING_KEYS.lastServerSeq),
    db.syncState.get(SYNC_SETTING_KEYS.lastSyncAt),
  ]);
  return {
    pendingCount,
    lastServerSeq: seqRow ? Number(seqRow.value) || 0 : 0,
    lastSyncAt: syncAtRow ? Number(syncAtRow.value) || null : null,
  };
}

export async function resetSyncCursor(): Promise<void> {
  await db.syncState.put({ key: SYNC_SETTING_KEYS.lastServerSeq, value: '0' });
}

function keyFieldFor(entityType: SyncEntityTable): 'id' | 'date' | 'year' {
  if (entityType === 'journalEntries') return 'date';
  if (entityType === 'editions') return 'year';
  return 'id';
}

function toDbKey(entityType: SyncEntityTable, entityId: string): string | number {
  return entityType === 'editions' ? Number(entityId) : entityId;
}

function parseOutboxPayload(entry: SyncOutboxEntry): Record<string, unknown> | undefined {
  if (!entry.payloadJson) return undefined;
  try {
    return JSON.parse(entry.payloadJson) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

async function createConflictCopyIfRichDoc(
  entityType: SyncEntityTable,
  localRecord: Record<string, unknown>,
  deviceLabel: string
): Promise<boolean> {
  const now = Date.now();

  if (entityType === 'notes') {
    const localNote = localRecord as unknown as NotePage;
    const copy: NotePage = {
      ...localNote,
      id: uid('note'),
      title: buildConflictCopyTitle(localNote.title, deviceLabel),
      updatedAt: now,
      createdAt: now,
      version: 1,
      deletedAt: null,
    };
    await db.notes.add(copy);
    if (copy.localOnly !== true) {
      await db.syncOutbox.add({
        entityType: 'notes',
        entityId: copy.id,
        operation: 'upsert',
        updatedAt: now,
        version: 1,
        payloadJson: JSON.stringify(copy),
      });
    }
    return true;
  }

  if (entityType === 'whiteboards') {
    const localBoard = localRecord as unknown as WhiteboardDoc;
    const copy: WhiteboardDoc = {
      ...localBoard,
      id: uid('wb'),
      title: buildConflictCopyTitle(localBoard.title, deviceLabel),
      updatedAt: now,
      version: 1,
      deletedAt: null,
    };
    await db.whiteboards.add(copy);
    if (copy.localOnly !== true) {
      await db.syncOutbox.add({
        entityType: 'whiteboards',
        entityId: copy.id,
        operation: 'upsert',
        updatedAt: now,
        version: 1,
        payloadJson: JSON.stringify(copy),
      });
    }
    return true;
  }

  return false;
}

async function applyRemoteEnvelope(
  envelope: SyncRecordEnvelope,
  deviceLabel: string,
  hasDirtyLocal: boolean
): Promise<{ conflictCopyCreated: boolean }> {
  const table = db.table(envelope.entityType);
  const dbKey = toDbKey(envelope.entityType, envelope.entityId);
  const keyField = keyFieldFor(envelope.entityType);
  const existing = (await table.get(dbKey)) as Record<string, unknown> | undefined;

  // Never overwrite a record the user explicitly marked as localOnly on this device.
  if (existing && existing.localOnly === true) {
    return { conflictCopyCreated: false };
  }

  let conflictCopyCreated = false;
  if (existing && hasDirtyLocal && existing.deletedAt == null) {
    conflictCopyCreated = await createConflictCopyIfRichDoc(
      envelope.entityType,
      existing,
      deviceLabel
    );
  }

  if (envelope.operation === 'delete' || envelope.deletedAt != null) {
    const deletedAt = envelope.deletedAt ?? envelope.updatedAt;
    const tombstone = {
      ...(existing ?? {}),
      ...(envelope.payload ?? {}),
      [keyField]: dbKey,
      updatedAt: envelope.updatedAt,
      version: envelope.version,
      deletedAt,
    };
    await table.put(tombstone);
    return { conflictCopyCreated };
  }

  const merged: Record<string, unknown> = {
    ...(existing ?? {}),
    ...(envelope.payload ?? {}),
    [keyField]: dbKey,
    updatedAt: envelope.updatedAt,
    version: envelope.version,
    deletedAt: null,
  };

  // Preserve locally cached scan image dataUrl when remote sync only carries metadata + remoteObjectKey.
  if (
    envelope.entityType === 'scannedPages' &&
    existing &&
    typeof existing.dataUrl === 'string' &&
    !merged.dataUrl
  ) {
    merged.dataUrl = existing.dataUrl;
  }

  await table.put(merged);
  return { conflictCopyCreated };
}

export interface RunSyncOptions {
  /** Injectable SyncPort for unit testing or alternative adapters. */
  syncPort?: SyncPort;
  deviceLabel?: string;
  pageLimit?: number;
}

/**
 * Executes a full Push/Pull delta cycle between Dexie v6 (`SmemoLocalDB`)
 * and any backend conforming to `SyncPort` (default: `RestSyncAdapter`).
 *
 * Guarantees:
 * - Plan `base`: no-op (`skipped: 'plan_base'`), zero network traffic.
 * - `localOnly: true`: excluded on push and protected from remote overwrites on pull.
 * - `notes` & `whiteboards` conflicts: creates a conflict copy so edits are never lost.
 * - Soft deletes (`deletedAt`): refreshes local Orama search index after pull.
 */
export async function runSyncCycle(options: RunSyncOptions = {}): Promise<SyncCycleResult> {
  const planRaw = await getSetting('planTier', 'base');
  const plan = parsePlanTier(planRaw);
  if (plan !== 'pro') {
    return { status: 'skipped', reason: 'plan_base' };
  }

  let syncPort = options.syncPort;
  if (!syncPort) {
    const cfg = await getSyncConfig();
    if (!cfg.serverUrl) {
      return { status: 'skipped', reason: 'no_server' };
    }
    syncPort = new RestSyncAdapter({
      baseUrl: cfg.serverUrl,
      getAccessToken: async () => cfg.accessToken || null,
    });
  }

  const deviceLabel = options.deviceLabel ?? 'dispositivo';
  const pageLimit = options.pageLimit ?? 200;

  const seqRow = await db.syncState.get(SYNC_SETTING_KEYS.lastServerSeq);
  let cursor = seqRow ? Number(seqRow.value) || 0 : 0;

  let pushed = 0;
  let pulled = 0;
  let conflictsResolved = 0;
  let conflictCopiesCreated = 0;

  // 1. PUSH pending outbox entries (filtering out any record now marked localOnly)
  const outboxRows = await db.syncOutbox.orderBy('id').toArray();
  const entriesToDropImmediately: number[] = [];
  const activeOutboxRows: SyncOutboxEntry[] = [];
  const recordsToPush: SyncRecordEnvelope[] = [];

  for (const row of outboxRows) {
    const live = (await db.table(row.entityType).get(toDbKey(row.entityType, row.entityId))) as
      | Record<string, unknown>
      | undefined;

    if (live && live.localOnly === true) {
      if (row.id != null) entriesToDropImmediately.push(row.id);
      continue;
    }

    activeOutboxRows.push(row);
    recordsToPush.push({
      entityType: row.entityType,
      entityId: row.entityId,
      operation: row.operation,
      version: row.version,
      updatedAt: row.updatedAt,
      deletedAt: row.operation === 'delete' ? row.updatedAt : null,
      payload: parseOutboxPayload(row),
    });
  }

  if (entriesToDropImmediately.length > 0) {
    await db.syncOutbox.bulkDelete(entriesToDropImmediately);
  }

  if (recordsToPush.length > 0) {
    const pushRes = await syncPort.push({ cursor, records: recordsToPush });
    const acceptedKeys = new Set(
      pushRes.accepted.map((a) => `${a.entityType}:${a.entityId}`)
    );
    const conflictKeys = new Set(
      pushRes.conflicts.map((c) => `${c.entityType}:${c.entityId}`)
    );

    const idsToDelete: number[] = [];
    for (const row of activeOutboxRows) {
      const k = `${row.entityType}:${row.entityId}`;
      if (row.id != null && (acceptedKeys.has(k) || conflictKeys.has(k))) {
        idsToDelete.push(row.id);
      }
    }

    if (idsToDelete.length > 0) {
      await db.syncOutbox.bulkDelete(idsToDelete);
    }
    pushed = pushRes.accepted.length;

    for (const conflict of pushRes.conflicts) {
      const res = await applyRemoteEnvelope(conflict, deviceLabel, true);
      conflictsResolved += 1;
      if (res.conflictCopyCreated) conflictCopiesCreated += 1;
    }
  }

  // 2. PULL remote deltas until caught up
  let hasMore = true;
  while (hasMore) {
    const pullRes = await syncPort.pull(cursor, pageLimit);
    const remainingOutbox = await db.syncOutbox.toArray();
    const dirtyKeys = new Set(remainingOutbox.map((r) => `${r.entityType}:${r.entityId}`));

    for (const remoteRecord of pullRes.records) {
      const isDirty = dirtyKeys.has(`${remoteRecord.entityType}:${remoteRecord.entityId}`);
      const res = await applyRemoteEnvelope(remoteRecord, deviceLabel, isDirty);
      pulled += 1;
      if (isDirty) conflictsResolved += 1;
      if (res.conflictCopyCreated) conflictCopiesCreated += 1;
    }

    cursor = Math.max(cursor, pullRes.serverSeq);
    hasMore = pullRes.hasMore && pullRes.records.length > 0;
  }

  const now = Date.now();
  await db.syncState.bulkPut([
    { key: SYNC_SETTING_KEYS.lastServerSeq, value: String(cursor) },
    { key: SYNC_SETTING_KEYS.lastSyncAt, value: String(now) },
  ]);

  if (pulled > 0 || conflictsResolved > 0) {
    await refreshSearchIndexFromDb();
  }

  return {
    status: 'ok',
    pushed,
    pulled,
    conflictsResolved,
    conflictCopiesCreated,
    lastServerSeq: cursor,
    lastSyncAt: now,
  };
}
