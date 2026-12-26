import { z } from 'zod';
import { getEnv } from '../env.js';

export interface GeneratedFlashcardDraft {
  deck: string;
  front: string;
  back: string;
}

const flashcardArraySchema = z.array(
  z.object({
    front: z.string().min(1).max(300),
    back: z.string().min(1).max(600),
  })
);

/**
 * Zero-vendor-SDK adapter targeting any OpenAI-compatible HTTP endpoint
 * (`/chat/completions` and `/embeddings`).
 * Swap between Mistral EU, OpenAI, Gemini OpenAI-compat, Ollama, or vLLM
 * strictly through `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY`.
 */
export class OpenAiCompatAiAdapter {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly embeddingModel: string;
  private readonly embeddingDim: number;

  constructor(options?: {
    baseUrl?: string;
    apiKey?: string;
    model?: string;
    embeddingModel?: string;
    embeddingDim?: number;
  }) {
    const env = getEnv();
    this.baseUrl = (options?.baseUrl ?? env.AI_BASE_URL).replace(/\/+$/, '');
    this.apiKey = options?.apiKey ?? env.AI_API_KEY;
    this.model = options?.model ?? env.AI_MODEL;
    this.embeddingModel = options?.embeddingModel ?? env.AI_EMBEDDING_MODEL;
    this.embeddingDim = options?.embeddingDim ?? env.AI_EMBEDDING_DIM;
  }

  private headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
    };
  }

  async complete(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    options?: { model?: string; temperature?: number; maxTokens?: number }
  ): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({
        model: options?.model ?? this.model,
        messages,
        temperature: options?.temperature ?? 0.3,
        max_tokens: options?.maxTokens ?? 1024,
      }),
    });

    if (!res.ok) {
      throw new Error(`AI completion failed with HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() ?? '';
  }

  async generateFlashcards(
    sourceText: string,
    deck: string,
    maxCards = 8
  ): Promise<GeneratedFlashcardDraft[]> {
    const raw = await this.complete(
      [
        {
          role: 'system',
          content:
            `Sei un tutor di studio italiano. Rispondi SOLO con un array JSON valido di al massimo ${maxCards} oggetti ` +
            'nella forma [{"front":"domanda concisa","back":"risposta chiara"}]. Nessun testo extra o markdown.',
        },
        {
          role: 'user',
          content: `Genera flashcard FSRS da questo testo:\n\n${sourceText.slice(0, 12_000)}`,
        },
      ],
      { temperature: 0.2, maxTokens: 1200 }
    );

    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
    const parsed = flashcardArraySchema.parse(JSON.parse(cleaned));
    return parsed.slice(0, maxCards).map((item) => ({
      deck,
      front: item.front.trim(),
      back: item.back.trim(),
    }));
  }

  async embed(texts: string[]): Promise<{
    model: string;
    dimensions: number;
    vectors: number[][];
  }> {
    const res = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({
        model: this.embeddingModel,
        input: texts,
      }),
    });

    if (!res.ok) {
      throw new Error(`AI embeddings failed with HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      data?: Array<{ embedding?: number[] }>;
    };
    const vectors = (data.data ?? []).map((item) => item.embedding ?? []);
    return {
      model: this.embeddingModel,
      dimensions: vectors[0]?.length ?? this.embeddingDim,
      vectors,
    };
  }
}
