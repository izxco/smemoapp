# Smemo Backend Contract — Anti-Lock-In MVP (Italia / UE)

Questo documento definisce il contratto HTTP/JSON standard che qualsiasi backend (es. **Hono + TypeScript**, Go, Rust) può implementare per alimentare **Smemo Pro** senza vendor lock-in.

## Stack di riferimento (Docker Compose)

* **Runtime API:** Hono + TypeScript (`src/core/ports/ports.ts` condiviso)
* **Auth:** **`better-auth` su PostgreSQL** (sessioni/OIDC/OAuth 2.1 salvati nel DB proprietario; nessun Auth0/Clerk/Keycloak)
* **Database:** PostgreSQL 16 + `pgvector` (SQL puro, migrazioni versionate, dump standard `pg_dump`)
* **Media / Scansioni (`scannedPages`):** Object Storage S3-compatibile (OVH Milano / Aruba / MinIO). Il database salva **solo `remoteObjectKey`**, mai URL assoluti del provider.
* **IA & Embeddings:** Adapter OpenAI-compatible configurabile via `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` (switch trasparente tra Mistral, OpenAI, Gemini, Ollama/vLLM in UE). Ogni embedding salva sempre `embedding_model` + `embedding_dim`.
* **Agenti esterni:** Server **MCP** via `@modelcontextprotocol/sdk` (Streamable HTTP + OAuth 2.1).
* **Reverse Proxy:** Caddy (HTTPS automatico).

---

## Endpoints REST v1

### 1. `POST /sync/push`
Invia un batch di modifiche dalla `syncOutbox` client.
* I record con `localOnly: true` non vengono mai inviati dal client.
* I record `scannedPages` non includono `dataUrl` (solo metadati + `remoteObjectKey`).
* Il server assegna un `serverSeq` monotonically increasing (niente dipendenza dall'orologio client).
* Conflitti LWW su `notes` e `whiteboards` restituiscono il record vincente in `conflicts` così il client può salvare la propria versione come copia di conflitto.

### 2. `GET /sync/pull?cursor=<serverSeq>&limit=200`
Restituisce i delta con `serverSeq > cursor` ordinati in modo crescente.

### 3. `POST /media/presign-upload` & `GET /media/presign-download?key=<remoteObjectKey>`
Restituisce URL firmati a scadenza breve verso qualsiasi storage S3-compatibile.

### 4. `POST /ai/notes-to-flashcards`
Trasforma il testo di una nota BlockNote o il testo OCR di una `scannedPage` in un array di bozze `GeneratedFlashcardDraft[]` pronte per `ts-fsrs`.

### 5. `POST /mcp`
Espone i metodi del dominio (`search_workspace`, `create_note`, `list_exams`, `add_calendar_event`, `create_flashcard`) tramite protocollo MCP standard.
