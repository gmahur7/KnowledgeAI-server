// config/env.ts
import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),

  DATABASE_URL: z.string().url(),

  REDIS_URL: z.string().url(),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 chars'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 chars'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),

  COOKIE_DOMAIN: z.string().optional(),

  /** Application keyID from the B2 console, e.g. 005… */
  B2_KEY_ID: z.string().min(1),
  /** The secret shown only once, when the application key was created. */
  B2_APPLICATION_KEY: z.string().min(1),
  B2_BUCKET_NAME: z.string().min(1),
  /** S3 endpoint from Bucket Settings, e.g. https://s3.us-west-004.backblazeb2.com */
  B2_ENDPOINT: z.string().url(),
  /**
   * Must match the region embedded in B2_ENDPOINT, or signing fails. Derived
   * from the endpoint when unset; only needed for non-standard endpoint URLs.
   */
  B2_S3_REGION: z.string().min(1).optional(),
  /** Presigned URL lifetime, in seconds. */
  B2_PRESIGN_TTL: z.coerce.number().int().positive().default(900),

  /**
   * Which backend serves embeddings and the RAG chat model. `ollama` keeps
   * development entirely local (no API key, no per-token cost); `openai` is the
   * production path.
   */
  AI_PROVIDER: z.enum(['openai', 'ollama']).default('openai'),

  /**
   * Required when AI_PROVIDER=openai — enforced by the refinement below.
   * A blank `OPENAI_API_KEY=` line is normalised to absent so the Ollama path
   * works with the key left empty in .env.
   */
  OPENAI_API_KEY: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().min(1).optional()
  ),
  OPENAI_EMBEDDING_MODEL: z.string().default('text-embedding-3-small'),
  /** Chat model used to generate the grounded answer. */
  OPENAI_CHAT_MODEL: z.string().default('gpt-4o-mini'),

  /** Ollama's OpenAI-compatible API. The trailing /v1 is required. */
  OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434/v1'),
  OLLAMA_CHAT_MODEL: z.string().default('llama3.2'),
  OLLAMA_EMBEDDING_MODEL: z.string().default('nomic-embed-text'),
  /**
   * Native output width of OLLAMA_EMBEDDING_MODEL (nomic-embed-text = 768,
   * mxbai-embed-large = 1024). Vectors are zero-padded up to
   * EMBEDDING_DIMENSIONS before storage, which leaves cosine distance unchanged.
   */
  OLLAMA_EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(768),

  /**
   * Storage width of the pgvector `embedding` column. Changing this requires a
   * migration, so it stays fixed at 1536 across providers.
   */
  EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(1536),
}).superRefine((values, ctx) => {
  if (values.AI_PROVIDER === 'openai' && !values.OPENAI_API_KEY) {
    ctx.addIssue({
      code: 'custom',
      path: ['OPENAI_API_KEY'],
      message: 'OPENAI_API_KEY is required when AI_PROVIDER=openai',
    });
  }

  if (values.OLLAMA_EMBEDDING_DIMENSIONS > values.EMBEDDING_DIMENSIONS) {
    ctx.addIssue({
      code: 'custom',
      path: ['OLLAMA_EMBEDDING_DIMENSIONS'],
      message: `OLLAMA_EMBEDDING_DIMENSIONS (${values.OLLAMA_EMBEDDING_DIMENSIONS}) cannot exceed the ${values.EMBEDDING_DIMENSIONS}-dim storage column; pick a smaller embedding model`,
    });
  }
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('❌ Invalid environment configuration:');
    for (const issue of result.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }
  return result.data;
}

export const env = loadEnv();
