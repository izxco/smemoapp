import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { auth, requireAuth, type AuthVariables } from './auth.js';
import { closeDatabase, pingDatabase } from './db.js';
import { getEnv } from './env.js';
import { mcpRoutes } from './mcp/mcpServer.js';
import { aiRoutes } from './routes/ai.js';
import { mediaRoutes } from './routes/media.js';
import { syncRoutes } from './routes/sync.js';

const env = getEnv();
const app = new Hono<{ Variables: AuthVariables }>();

app.use(
  '*',
  cors({
    origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean),
    credentials: true,
    allowHeaders: ['Content-Type', 'Authorization', 'mcp-session-id'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

app.get('/health', async (c) => {
  try {
    const dbOk = await pingDatabase();
    return c.json({ status: dbOk ? 'ok' : 'degraded', db: dbOk });
  } catch {
    return c.json({ status: 'degraded', db: false }, 503);
  }
});

// Self-hosted authentication (better-auth on PostgreSQL)
app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

// Protected API routes (require valid better-auth session)
app.use('/sync/*', requireAuth);
app.use('/media/*', requireAuth);
app.use('/ai/*', requireAuth);
app.use('/mcp', requireAuth);
app.use('/mcp/*', requireAuth);

app.route('/sync', syncRoutes);
app.route('/media', mediaRoutes);
app.route('/ai', aiRoutes);
app.route('/mcp', mcpRoutes);

const server = serve(
  {
    fetch: app.fetch,
    port: env.PORT,
  },
  (info) => {
    console.log(`SMEMO portable backend listening on http://localhost:${info.port}`);
  }
);

const shutdown = async () => {
  server.close();
  await closeDatabase();
  process.exit(0);
};

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
