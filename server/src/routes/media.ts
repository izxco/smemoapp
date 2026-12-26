import { Hono } from 'hono';
import { z } from 'zod';
import { pool } from '../db.js';
import type { AuthVariables } from '../auth.js';
import {
  buildScopedObjectKey,
  deleteMediaObject,
  isObjectKeyOwnedByUser,
  presignMediaDownload,
  presignMediaUpload,
} from '../adapters/s3MediaAdapter.js';

const presignUploadSchema = z.object({
  scanId: z.string().min(1).max(160),
  mimeType: z.enum(['image/webp', 'image/jpeg']),
  byteSize: z.number().int().positive().max(15 * 1024 * 1024), // max 15 MB per scan
});

export const mediaRoutes = new Hono<{ Variables: AuthVariables }>();

mediaRoutes.post('/presign-upload', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = presignUploadSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid media upload request', details: parsed.error.flatten() }, 400);
  }

  const userId = c.get('userId');
  const objectKey = buildScopedObjectKey(userId, parsed.data.scanId, parsed.data.mimeType);

  await pool.query(
    `INSERT INTO media_objects (user_id, object_key, mime_type, byte_size)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (object_key) DO UPDATE SET
       mime_type = EXCLUDED.mime_type,
       byte_size = EXCLUDED.byte_size`,
    [userId, objectKey, parsed.data.mimeType, parsed.data.byteSize]
  );

  const signed = await presignMediaUpload(objectKey, parsed.data.mimeType);
  return c.json({ objectKey, ...signed });
});

mediaRoutes.get('/presign-download', async (c) => {
  const userId = c.get('userId');
  const objectKey = c.req.query('key') ?? '';
  if (!objectKey || !isObjectKeyOwnedByUser(userId, objectKey)) {
    return c.json({ error: 'Forbidden or invalid object key' }, 403);
  }

  const signed = await presignMediaDownload(objectKey);
  return c.json({ objectKey, ...signed });
});

mediaRoutes.delete('/', async (c) => {
  const userId = c.get('userId');
  const objectKey = c.req.query('key') ?? '';
  if (!objectKey || !isObjectKeyOwnedByUser(userId, objectKey)) {
    return c.json({ error: 'Forbidden or invalid object key' }, 403);
  }

  await deleteMediaObject(objectKey);
  await pool.query(`DELETE FROM media_objects WHERE user_id = $1 AND object_key = $2`, [
    userId,
    objectKey,
  ]);
  return c.json({ deleted: true, objectKey });
});
