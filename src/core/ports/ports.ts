/**
 * Anti-lock-in Port interfaces for Smemo App.
 *
 * All external infrastructure (sync backend, S3-compatible media storage,
 * AI / embedding providers, authentication via better-auth, billing, and
 * search indexing) sits strictly behind these standard TypeScript ports.
 * Zero third-party SDK imports are allowed in this module.
 */

export type SyncEntityTable =
  | 'notes'
  | 'exams'
  | 'whiteboards'
  | 'calendarEvents'
  | 'flashcards'
  | 'quickNotes'
  | 'journalEntries'
  | 'editions'
  | 'scannedPages'
  | 'customSections'
  | 'entityLinks';

export interface SyncableMeta {
  updatedAt?: number;
  version?: number;
  deletedAt?: number | null;
  localOnly?: boolean;
}

export type OutboxOperation = 'upsert' | 'delete';

export interface SyncOutboxEntry {
  id?: number; // autoincrement local queue key
  entityType: SyncEntityTable;
  entityId: string;
  operation: OutboxOperation;
  updatedAt: number;
  version: number;
  payloadJson?: string;
}

export interface SyncStateEntry {
  key: string;
  value: string;
}

export interface SyncRecordEnvelope {
  entityType: SyncEntityTable;
  entityId: string;
  operation: OutboxOperation;
  version: number;
  updatedAt: number;
  deletedAt?: number | null;
  serverSeq?: number;
  payload?: Record<string, unknown>;
}

export interface SyncPushRequest {
  cursor: number;
  records: SyncRecordEnvelope[];
}

export interface SyncPushResponse {
  serverSeq: number;
  accepted: Array<{ entityType: SyncEntityTable; entityId: string; serverSeq: number }>;
  conflicts: SyncRecordEnvelope[];
}

export interface SyncPullResponse {
  serverSeq: number;
  hasMore: boolean;
  records: SyncRecordEnvelope[];
}

/**
 * Standard REST/JSON delta sync contract.
 * Compatible with any backend implementing `/sync/push` and `/sync/pull`.
 */
export interface SyncPort {
  push(request: SyncPushRequest): Promise<SyncPushResponse>;
  pull(cursor: number, limit?: number): Promise<SyncPullResponse>;
}

/**
 * Provider-agnostic S3-compatible media storage contract.
 * Database records store only `remoteObjectKey`, never absolute provider URLs.
 */
export interface MediaStoragePort {
  requestUpload(
    objectKey: string,
    mimeType: string,
    byteSize: number
  ): Promise<{ uploadUrl: string; headers?: Record<string, string>; expiresAt: number }>;
  requestDownload(
    objectKey: string
  ): Promise<{ downloadUrl: string; expiresAt: number }>;
  deleteObject(objectKey: string): Promise<void>;
}

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiCompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface GeneratedFlashcardDraft {
  deck: string;
  front: string;
  back: string;
}

/**
 * Provider-agnostic AI & Embedding contract (designed for OpenAI-compatible endpoints
 * so Mistral, OpenAI, Gemini, Ollama, or vLLM can be swapped via env configuration).
 */
export interface AiProviderPort {
  complete(messages: AiMessage[], options?: AiCompletionOptions): Promise<string>;
  generateFlashcards(sourceText: string, deck: string): Promise<GeneratedFlashcardDraft[]>;
  embed(texts: string[]): Promise<{ model: string; dimensions: number; vectors: number[][] }>;
}

export interface AuthSession {
  userId: string;
  email: string;
  expiresAt: number;
}

/**
 * Standard authentication port (target MVP adapter: `better-auth` on PostgreSQL).
 */
export interface AuthPort {
  getSession(): Promise<AuthSession | null>;
  getAccessToken(): Promise<string | null>;
  signOut(): Promise<void>;
}

export type SubscriptionSource = 'local_free' | 'web_stripe' | 'ios_storekit' | 'android_play' | 'manual_code';

export interface SubscriptionStatus {
  planTier: 'base' | 'pro';
  source: SubscriptionSource;
  expiresAt: number | null;
}

/**
 * Decoupled billing port so Stripe, StoreKit, Play Billing, and promo codes
 * all map to the same canonical subscription state.
 */
export interface BillingPort {
  getSubscriptionStatus(): Promise<SubscriptionStatus>;
  openCheckout(plan: 'pro'): Promise<void>;
}

export type SearchEntityKind = 'note' | 'exam' | 'whiteboard' | 'event' | 'flashcard';

export interface SearchDocument {
  id: string;
  entityType: SyncEntityTable;
  kind: SearchEntityKind;
  title: string;
  subtitle: string;
  body: string;
  section: 'appunti' | 'kanban' | 'lavagna' | 'calendario' | 'flashcard';
  targetId: string;
}

/**
 * Local full-text search port (default adapter: Orama).
 * Soft-deleted entities must always be removed via `removeByEntity`.
 */
export interface SearchIndexPort {
  indexAll(docs: SearchDocument[]): Promise<void>;
  upsert(doc: SearchDocument): Promise<void>;
  removeByEntity(entityType: SyncEntityTable, entityId: string): Promise<void>;
  search(query: string, limit?: number): Promise<SearchDocument[]>;
}
