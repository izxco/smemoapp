import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgres://smemo:smemo_change_me@localhost:5432/smemo'),

  // better-auth on PostgreSQL
  BETTER_AUTH_SECRET: z
    .string()
    .min(16, 'BETTER_AUTH_SECRET must be at least 16 chars in production')
    .default('dev_only_secret_change_me_please_123456'),
  BETTER_AUTH_URL: z.string().url().default('http://localhost:3000'),

  // S3-compatible object storage (OVH Milano / Aruba / MinIO / R2 / B2)
  S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
  S3_REGION: z.string().default('eu-south-1'),
  S3_BUCKET: z.string().default('smemo-media'),
  S3_ACCESS_KEY_ID: z.string().default('smemo_minio'),
  S3_SECRET_ACCESS_KEY: z.string().default('smemo_minio_secret'),
  S3_FORCE_PATH_STYLE: z
    .string()
    .transform((v) => v === 'true' || v === '1')
    .default('true'),

  // OpenAI-compatible AI & Embeddings endpoint
  AI_BASE_URL: z.string().url().default('https://api.mistral.ai/v1'),
  AI_API_KEY: z.string().default(''),
  AI_MODEL: z.string().default('mistral-small-latest'),
  AI_EMBEDDING_MODEL: z.string().default('mistral-embed'),
  AI_EMBEDDING_DIM: z.coerce.number().int().positive().default(1024),
});

export type ServerEnv = z.infer<typeof envSchema>;

let cachedEnv: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = envSchema.parse(process.env);
  }
  return cachedEnv;
}
