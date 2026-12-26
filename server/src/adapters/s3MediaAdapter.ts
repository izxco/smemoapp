import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getEnv } from '../env.js';

const env = getEnv();

const s3Client = new S3Client({
  region: env.S3_REGION,
  endpoint: env.S3_ENDPOINT,
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  // Mandatory for S3-compatible providers (OVH, Aruba, RustFS, MinIO, R2):
  // avoids baking an empty-body CRC32 checksum into pre-signed PUT URLs.
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  },
});

export function buildScopedObjectKey(userId: string, scanId: string, mimeType: string): string {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeScan = scanId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
  return `scans/${safeUser}/${safeScan}.${ext}`;
}

export function isObjectKeyOwnedByUser(userId: string, objectKey: string): boolean {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const normalized = objectKey.replace(/\\/g, '/');
  if (normalized.includes('..')) return false;
  return normalized.startsWith(`scans/${safeUser}/`);
}

/**
 * Provider-agnostic S3-compatible media adapter.
 * Works identically on OVH Milano, Aruba Object Storage, MinIO, Cloudflare R2, or Backblaze B2.
 */
export async function presignMediaUpload(
  objectKey: string,
  mimeType: string,
  expiresInSeconds = 300
): Promise<{ uploadUrl: string; expiresAt: number }> {
  const cmd = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: objectKey,
    ContentType: mimeType,
  });
  const uploadUrl = await getSignedUrl(s3Client, cmd, { expiresIn: expiresInSeconds });
  return { uploadUrl, expiresAt: Date.now() + expiresInSeconds * 1000 };
}

export async function presignMediaDownload(
  objectKey: string,
  expiresInSeconds = 300
): Promise<{ downloadUrl: string; expiresAt: number }> {
  const cmd = new GetObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: objectKey,
  });
  const downloadUrl = await getSignedUrl(s3Client, cmd, { expiresIn: expiresInSeconds });
  return { downloadUrl, expiresAt: Date.now() + expiresInSeconds * 1000 };
}

export async function deleteMediaObject(objectKey: string): Promise<void> {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: objectKey,
    })
  );
}
