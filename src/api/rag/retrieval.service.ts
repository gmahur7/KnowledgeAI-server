import type { ChunkRepository } from "../../infra/chunking/chunking.repository.js";
import type { EmbeddingProvider } from "../../infra/embeddings/embedding-provider.interface.js";

export interface RetrievedChunk {
  content: string;
  documentId: string;
  similarityScore: number;
}

export class RetrievalService {
  constructor(
    private readonly embeddingProvider: EmbeddingProvider,
    private readonly chunkRepository: ChunkRepository,
  ) {}

  async retrieve(
    organizationId: string,
    query: string,
    options: { limit?: number; knowledgeBaseId?: string; minSimilarity?: number } = {},
  ): Promise<RetrievedChunk[]> {
    const [queryEmbedding] = await this.embeddingProvider.embedBatch([query]);

    return this.chunkRepository.findSimilar(organizationId, queryEmbedding!, {
      limit: options.limit ?? 10,
      minSimilarity: options.minSimilarity,
      knowledgeBaseId: options.knowledgeBaseId,
    });
  }
}