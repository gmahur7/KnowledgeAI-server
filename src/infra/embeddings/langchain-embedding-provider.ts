import { OpenAIEmbeddings } from '@langchain/openai';
import type { EmbeddingProvider } from './embedding-provider.interface.js';

export class LangChainEmbeddingProvider implements EmbeddingProvider {
  private readonly client: OpenAIEmbeddings;

  constructor(
    apiKey: string,
    public readonly modelName: string = 'text-embedding-3-small',
    public readonly dimensions: number = 1536,
    public readonly maxBatchItems: number = 2048,
    public readonly maxBatchTokens: number = 300_000
  ) {
    this.client = new OpenAIEmbeddings({ apiKey, modelName });
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    return this.client.embedDocuments(texts);
  }
}
