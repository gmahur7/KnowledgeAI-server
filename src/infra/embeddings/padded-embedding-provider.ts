import type { EmbeddingProvider } from './embedding-provider.interface.js';

/**
 * Widens a provider's vectors to the storage column's width by right-padding
 * with zeros.
 *
 * The `chunks.embedding` column is a fixed `vector(1536)` (sized for OpenAI's
 * text-embedding-3-small), but local Ollama models emit narrower vectors —
 * nomic-embed-text is 768, mxbai-embed-large is 1024. Rather than keep a
 * dev-only migration that changes the column width, narrow vectors are padded.
 *
 * Zero-padding is lossless for the cosine operator this codebase searches with:
 * appending zeros to both operands changes neither the dot product nor either
 * magnitude, so `1 - (a <=> b)` scores and their ordering are identical to
 * searching in the model's native width.
 *
 * Vectors from different models are still mutually incomparable regardless of
 * padding, so switching AI_PROVIDER requires re-ingesting existing documents.
 */
export class PaddedEmbeddingProvider implements EmbeddingProvider {
  constructor(
    private readonly inner: EmbeddingProvider,
    /** Target width — the pgvector column's declared dimensionality. */
    public readonly dimensions: number
  ) {
    if (inner.dimensions > dimensions) {
      throw new Error(
        `Embedding model ${inner.modelName} produces ${inner.dimensions} dimensions, which exceeds the ${dimensions}-dim storage column`
      );
    }
  }

  get modelName(): string {
    return this.inner.modelName;
  }

  get maxBatchItems(): number {
    return this.inner.maxBatchItems;
  }

  get maxBatchTokens(): number {
    return this.inner.maxBatchTokens;
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const vectors = await this.inner.embedBatch(texts);
    return vectors.map((vector) => this.pad(vector));
  }

  private pad(vector: number[]): number[] {
    if (vector.length === this.dimensions) {
      return vector;
    }
    if (vector.length > this.dimensions) {
      // The model disagreed with its configured width; fail loudly rather than
      // silently truncating, which would corrupt every similarity score.
      throw new Error(
        `Embedding model ${this.modelName} returned ${vector.length} dimensions, which exceeds the ${this.dimensions}-dim storage column`
      );
    }
    return [...vector, ...new Array<number>(this.dimensions - vector.length).fill(0)];
  }
}
