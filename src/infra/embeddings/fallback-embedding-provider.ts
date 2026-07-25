import type { Logger } from "pino";
import type { EmbeddingProvider } from "./embedding-provider.interface.js";

export class FallbackEmbeddingProvider implements EmbeddingProvider {
  constructor(
    private readonly primary: EmbeddingProvider,
    private readonly fallback: EmbeddingProvider,
    private readonly logger: Logger,
  ) {
    if (primary.dimensions !== fallback.dimensions) {
      throw new Error("Primary and fallback embedding providers must produce the same dimensions");
    }
  }

  get modelName() { return this.primary.modelName; }
  get dimensions() { return this.primary.dimensions; }
  get maxBatchItems() { return Math.min(this.primary.maxBatchItems, this.fallback.maxBatchItems); }
  get maxBatchTokens() { return Math.min(this.primary.maxBatchTokens, this.fallback.maxBatchTokens); }

  async embedBatch(texts: string[]): Promise<number[][]> {
    try {
      return await this.primary.embedBatch(texts);
    } catch (error) {
      this.logger.warn({
        message: "Primary embedding provider failed, falling back",
        primary: this.primary.modelName,
        fallback: this.fallback.modelName,
        error: error instanceof Error ? error.message : error,
      });
      return this.fallback.embedBatch(texts);
    }
  }
}