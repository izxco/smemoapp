import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { Hono } from 'hono';
import { z } from 'zod';
import { pool } from '../db.js';
import type { AuthVariables } from '../auth.js';

/**
 * Builds a stateless per-request MCP Server scoped strictly to the authenticated `userId`.
 * Tools mirror Smemo's core domain service (`search_workspace`, `create_note`, `list_exams`,
 * `add_calendar_event`, `create_flashcard`) so external AI agents work over the exact same
 * Postgres sync store as the PWA / Capacitor app.
 */
function createUserScopedMcpServer(userId: string): McpServer {
  const server = new McpServer({
    name: 'smemo-mcp',
    version: '1.0.0',
  });

  server.registerTool(
    'search_workspace',
    {
      title: 'Cerca nel workspace Smemo',
      description: 'Cerca tra note, esami, eventi calendario e flashcard attivi dell’utente.',
      inputSchema: {
        query: z.string().min(1).max(200),
        limit: z.number().int().min(1).max(30).optional(),
      },
    },
    async ({ query, limit }) => {
      const pattern = `%${query.trim()}%`;
      const maxRows = limit ?? 12;
      const res = await pool.query<{
        entity_type: string;
        entity_id: string;
        payload: Record<string, unknown>;
        updated_at: string;
      }>(
        `SELECT entity_type, entity_id, payload, updated_at
         FROM sync_records
         WHERE user_id = $1
           AND deleted_at IS NULL
           AND payload::text ILIKE $2
         ORDER BY updated_at DESC
         LIMIT $3`,
        [userId, pattern, maxRows]
      );

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              res.rows.map((r) => ({
                entityType: r.entity_type,
                entityId: r.entity_id,
                updatedAt: Number(r.updated_at),
                payload: r.payload,
              })),
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.registerTool(
    'create_note',
    {
      title: 'Crea una nuova Smemo Nota',
      description: 'Aggiunge una nuova nota sincronizzata nel workspace dell’utente.',
      inputSchema: {
        title: z.string().min(1).max(200),
        course: z.string().min(1).max(120).optional(),
        content: z.string().min(1).max(20_000),
        emoji: z.string().max(8).optional(),
      },
    },
    async ({ title, course, content, emoji }) => {
      const now = Date.now();
      const id = `note-${randomUUID()}`;
      const payload = {
        id,
        title: title.trim(),
        emoji: emoji ?? '💡',
        course: course?.trim() || 'Generale',
        blocksJson: JSON.stringify([{ type: 'paragraph', content }]),
        plainText: content.trim(),
        pinned: false,
        createdAt: now,
        updatedAt: now,
        version: 1,
        deletedAt: null,
      };

      await pool.query(
        `INSERT INTO sync_records
           (user_id, entity_type, entity_id, operation, version, updated_at, deleted_at, server_seq, payload)
         VALUES ($1, 'notes', $2, 'upsert', 1, $3, NULL, nextval('sync_server_seq'), $4::jsonb)`,
        [userId, id, now, JSON.stringify(payload)]
      );

      return {
        content: [{ type: 'text', text: JSON.stringify({ created: true, note: payload }) }],
      };
    }
  );

  server.registerTool(
    'list_exams',
    {
      title: 'Elenca esami / attività Bacheca',
      description: 'Restituisce gli esami o le attività attive nel modulo Bacheca/Libretto.',
    },
    async () => {
      const res = await pool.query<{ entity_id: string; payload: Record<string, unknown> }>(
        `SELECT entity_id, payload
         FROM sync_records
         WHERE user_id = $1 AND entity_type = 'exams' AND deleted_at IS NULL
         ORDER BY updated_at DESC
         LIMIT 100`,
        [userId]
      );
      return {
        content: [{ type: 'text', text: JSON.stringify(res.rows.map((r) => r.payload), null, 2) }],
      };
    }
  );

  server.registerTool(
    'add_calendar_event',
    {
      title: 'Aggiungi evento calendario',
      description: 'Crea un nuovo evento in Smemo Calendario (formato YYYY-MM-DD HH:mm).',
      inputSchema: {
        title: z.string().min(1).max(200),
        start: z.string().min(10).max(20),
        end: z.string().min(10).max(20),
        category: z.enum(['lezione', 'appello', 'studio', 'scadenza']).optional(),
        location: z.string().max(120).optional(),
        description: z.string().max(2000).optional(),
      },
    },
    async ({ title, start, end, category, location, description }) => {
      const now = Date.now();
      const id = `ev-${randomUUID()}`;
      const payload = {
        id,
        title: title.trim(),
        start,
        end,
        category: category ?? 'studio',
        location: location ?? '',
        description: description ?? '',
        updatedAt: now,
        version: 1,
        deletedAt: null,
      };

      await pool.query(
        `INSERT INTO sync_records
           (user_id, entity_type, entity_id, operation, version, updated_at, deleted_at, server_seq, payload)
         VALUES ($1, 'calendarEvents', $2, 'upsert', 1, $3, NULL, nextval('sync_server_seq'), $4::jsonb)`,
        [userId, id, now, JSON.stringify(payload)]
      );

      return {
        content: [{ type: 'text', text: JSON.stringify({ created: true, event: payload }) }],
      };
    }
  );

  server.registerTool(
    'create_flashcard',
    {
      title: 'Crea flashcard di ripasso',
      description: 'Aggiunge una nuova scheda pronta per la ripetizione spaziata (ts-fsrs).',
      inputSchema: {
        deck: z.string().min(1).max(120),
        front: z.string().min(1).max(400),
        back: z.string().min(1).max(1000),
      },
    },
    async ({ deck, front, back }) => {
      const now = Date.now();
      const id = `fc-${randomUUID()}`;
      const payload = {
        id,
        deck: deck.trim(),
        front: front.trim(),
        back: back.trim(),
        cardJson: JSON.stringify({}),
        dueAt: now,
        createdAt: now,
        updatedAt: now,
        version: 1,
        deletedAt: null,
      };

      await pool.query(
        `INSERT INTO sync_records
           (user_id, entity_type, entity_id, operation, version, updated_at, deleted_at, server_seq, payload)
         VALUES ($1, 'flashcards', $2, 'upsert', 1, $3, NULL, nextval('sync_server_seq'), $4::jsonb)`,
        [userId, id, now, JSON.stringify(payload)]
      );

      return {
        content: [{ type: 'text', text: JSON.stringify({ created: true, flashcard: payload }) }],
      };
    }
  );

  return server;
}

export const mcpRoutes = new Hono<{ Variables: AuthVariables }>();

mcpRoutes.all('/', async (c) => {
  const userId = c.get('userId');
  const server = createUserScopedMcpServer(userId);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless mode: horizontally scalable across containers
    enableJsonResponse: true, // materialize full JSON-RPC response before returning to Hono
  });

  await server.connect(transport);
  try {
    return await transport.handleRequest(c.req.raw);
  } finally {
    await server.close();
  }
});
