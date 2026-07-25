import type { EmbeddingModel } from 'ai';
import { embedMany } from 'ai';
import type { EmbeddingProvider } from './embedding-provider.interface.js';

export class VercelAiEmbeddingProvider implements EmbeddingProvider {
  constructor(
    private readonly model: EmbeddingModel,
    public readonly modelName: string,
    public readonly dimensions: number,
    public readonly maxBatchItems: number = 2048,
    public readonly maxBatchTokens: number = 300_000
  ) {}

  async embedBatch(texts: string[]): Promise<number[][]> {
    const { embeddings } = await embedMany({ model: this.model, values: texts });
    return embeddings;
  }
}
