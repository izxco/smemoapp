# SMEMO Backend — Anti-Lock-In Portable Server

Backend MVP portabile per **Smemo Pro**, costruito esclusivamente su standard aperti e spostabile tra **Aruba Cloud**, **OVHcloud Milano**, **Hetzner** o server locale con un solo `docker-compose.yml`.

## Stack
* **API:** Hono + TypeScript (`@hono/node-server`)
* **Auth:** **`better-auth` su PostgreSQL** (zero Auth0/Clerk/Keycloak)
* **Database:** PostgreSQL 16 + `pgvector` (`migrations/001_init.sql` in SQL puro)
* **Storage scansioni (`scannedPages`):** qualsiasi Object Storage **S3-compatibile** (solo `remoteObjectKey` nel DB)
* **IA & Embeddings:** endpoint **OpenAI-compatible** configurabile via `.env` (Mistral EU, OpenAI, Gemini, Ollama, vLLM)
* **Agenti esterni:** server **MCP** (`@modelcontextprotocol/sdk`, Streamable HTTP)
* **Reverse Proxy:** Caddy (HTTPS automatico con `--profile prod`)

## Avvio rapido in locale

```bash
cd server
cp .env.example .env
docker compose --profile local-s3 up -d
```

* API health check: `http://localhost:3000/health`
* Auth endpoints (`better-auth`): `http://localhost:3000/api/auth/*`
* Sync delta endpoints: `POST /sync/push`, `GET /sync/pull?cursor=0`
* Media S3 endpoints: `POST /media/presign-upload`, `GET /media/presign-download?key=...`
* IA endpoint: `POST /ai/notes-to-flashcards`
* MCP remoto: `POST /mcp`

## Sviluppo e test senza Docker

```bash
npm install
npm run typecheck
npm test
```

## Migrazione tra provider italiani/UE
1. `pg_dump` del database PostgreSQL
2. Copia del bucket S3 (`rclone sync`)
3. Aggiornamento di `S3_ENDPOINT` / `S3_REGION` nel `.env`
4. `docker compose --profile prod up -d`
