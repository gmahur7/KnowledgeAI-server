import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createOpenAI } from '@ai-sdk/openai';
import type { LanguageModel } from 'ai';

import { env } from '../../config/env.js';

/**
 * Resolves the chat model used to generate grounded RAG answers.
 *
 * Ollama is reached through its OpenAI-compatible `/v1` API, so both providers
 * are plain AI SDK `LanguageModel`s and the RAG service is agnostic to which is
 * configured.
 */
export function createChatModel(): LanguageModel {
  if (env.AI_PROVIDER === 'ollama') {
    const ollama = createOpenAICompatible({
      name: 'ollama',
      baseURL: env.OLLAMA_BASE_URL,
      // Ollama ignores auth, but the client requires a non-empty value.
      apiKey: 'ollama',
    });
    return ollama.chatModel(env.OLLAMA_CHAT_MODEL);
  }

  // Guaranteed present for AI_PROVIDER=openai by the env schema refinement.
  const openai = createOpenAI({ apiKey: env.OPENAI_API_KEY! });
  return openai(env.OPENAI_CHAT_MODEL);
}
