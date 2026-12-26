import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthVariables } from '../auth.js';
import { OpenAiCompatAiAdapter } from '../adapters/openaiCompatAiAdapter.js';

const flashcardsRequestSchema = z.object({
  deck: z.string().min(1).max(120).default('Generale'),
  sourceText: z.string().min(20).max(20_000),
  maxCards: z.number().int().min(1).max(20).default(8),
});

export const aiRoutes = new Hono<{ Variables: AuthVariables }>();
const ai = new OpenAiCompatAiAdapter();

aiRoutes.post('/notes-to-flashcards', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = flashcardsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid AI flashcards request', details: parsed.error.flatten() }, 400);
  }

  try {
    const drafts = await ai.generateFlashcards(
      parsed.data.sourceText,
      parsed.data.deck,
      parsed.data.maxCards
    );
    return c.json({ deck: parsed.data.deck, flashcards: drafts });
  } catch (err) {
    console.error('[ai/notes-to-flashcards] error:', err);
    return c.json({ error: 'AI generation failed. Check AI_BASE_URL and AI_API_KEY.' }, 502);
  }
});
