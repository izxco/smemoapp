-- ===========================================================================
-- Smemo Backend Schema v1 — PostgreSQL 16 + pgvector (pure standard SQL)
-- Zero vendor lock-in: compatible with Aruba, OVH Milano, Hetzner, or local.
-- ===========================================================================

CREATE EXTENSION IF NOT EXISTS vector;

-- ---------------------------------------------------------------------------
-- 1. better-auth core tables (PostgreSQL storage)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "user" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  image TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "session" (
  id TEXT PRIMARY KEY,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  token TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  id TEXT PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" TIMESTAMPTZ,
  "refreshTokenExpiresAt" TIMESTAMPTZ,
  scope TEXT,
  password TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "verification" (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 2. Sync delta store (server-assigned monotonic server_seq for LWW v1)
-- ---------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS sync_server_seq START 1;

CREATE TABLE IF NOT EXISTS sync_records (
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('upsert', 'delete')),
  version INTEGER NOT NULL DEFAULT 1,
  updated_at BIGINT NOT NULL,
  deleted_at BIGINT,
  server_seq BIGINT NOT NULL DEFAULT nextval('sync_server_seq'),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  PRIMARY KEY (user_id, entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_sync_records_user_seq
  ON sync_records (user_id, server_seq ASC);

-- ---------------------------------------------------------------------------
-- 3. Media metadata (NEVER stores absolute provider URLs — only object_key)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS media_objects (
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  object_key TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL,
  byte_size BIGINT NOT NULL CHECK (byte_size >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_objects_user
  ON media_objects (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 4. Semantic search embeddings (anti-lock-in: stores model name & dimension)
-- Always keep source_text in plain text so embeddings can be regenerated
-- whenever AI_EMBEDDING_MODEL changes.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sync_embeddings (
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  embedding_model TEXT NOT NULL,
  embedding_dim INTEGER NOT NULL,
  source_text TEXT NOT NULL,
  embedding vector,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, entity_type, entity_id)
);

-- ---------------------------------------------------------------------------
-- 5. Decoupled canonical subscription state (matches BillingPort)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subscriptions (
  user_id TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL DEFAULT 'base' CHECK (plan_tier IN ('base', 'pro')),
  source TEXT NOT NULL DEFAULT 'local_free'
    CHECK (source IN ('local_free', 'web_stripe', 'ios_storekit', 'android_play', 'manual_code')),
  external_ref TEXT,
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
