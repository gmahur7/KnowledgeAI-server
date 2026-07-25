import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

import { env } from '../../config/env.js';
import { LangChainEmbeddingProvider } from './langchain-embedding-provider.js';
import { VercelAiEmbeddingProvider } from './vercel-ai-embedding-provider.js';
import { PaddedEmbeddingProvider } from './padded-embedding-provider.js';
import type { EmbeddingProvider } from './embedding-provider.interface.js';

/**
 * Single source of truth for the embedding provider. Both the ingestion worker
 * (embedding chunks) and the retrieval service (embedding queries) must use the
 * same model and dimensionality, otherwise similarity search compares vectors
 * from different spaces. Constructing it here keeps them in lockstep.
 */
export function createEmbeddingProvider(): EmbeddingProvider {
  if (env.AI_PROVIDER === 'ollama') {
    return createOllamaEmbeddingProvider();
  }

  return new LangChainEmbeddingProvider(
    // Guaranteed present for AI_PROVIDER=openai by the env schema refinement.
    env.OPENAI_API_KEY!,
    env.OPENAI_EMBEDDING_MODEL,
    env.EMBEDDING_DIMENSIONS
  );
}

/**
 * Ollama over its OpenAI-compatible `/v1/embeddings` endpoint, so no
 * Ollama-specific SDK is needed. Local models are small: batches are kept
 * modest because Ollama processes them serially on the host's CPU/GPU.
 */
function createOllamaEmbeddingProvider(): EmbeddingProvider {
  const ollama = createOpenAICompatible({
    name: 'ollama',
    baseURL: env.OLLAMA_BASE_URL,
    // Ollama ignores auth, but the client requires a non-empty value.
    apiKey: 'ollama',
  });

  const native = new VercelAiEmbeddingProvider(
    ollama.textEmbeddingModel(env.OLLAMA_EMBEDDING_MODEL),
    env.OLLAMA_EMBEDDING_MODEL,
    env.OLLAMA_EMBEDDING_DIMENSIONS,
    64,
    8_000
  );

  // Pad the model's native width up to the fixed vector(1536) storage column.
  return new PaddedEmbeddingProvider(native, env.EMBEDDING_DIMENSIONS);
}
