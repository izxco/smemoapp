import { betterAuth } from 'better-auth';
import type { Context, Next } from 'hono';
import { pool } from './db.js';
import { getEnv } from './env.js';

const env = getEnv();

/**
 * Self-hosted authentication powered by `better-auth` on PostgreSQL.
 * Zero lock-in to Auth0, Clerk, Firebase Auth, or Keycloak.
 */
export const auth = betterAuth({
  database: pool,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
});

export type AuthVariables = {
  userId: string;
  userEmail: string;
};

/**
 * Verifies the active `better-auth` session (via Cookie or Authorization header)
 * and populates `userId` and `userEmail` in Hono context variables.
 */
export async function requireAuth(
  c: Context<{ Variables: AuthVariables }>,
  next: Next
): Promise<Response | void> {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session?.user) {
    return c.json({ error: 'Unauthorized: valid session required.' }, 401);
  }

  c.set('userId', session.user.id);
  c.set('userEmail', session.user.email);
  await next();
}
