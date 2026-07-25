import { streamText, type LanguageModel } from 'ai';
import type { DocumentRepository } from '../document/document.repository.js';
import type { RetrievalService, RetrievedChunk } from './retrieval.service.js';
import { buildRagPrompt } from './prompt-builder.js';
import { selectChunksWithinBudget } from './token-budget.js';

const MIN_SIMILARITY_THRESHOLD = 0.5;
const CONTEXT_TOKEN_BUDGET = 6000;

export class RagService {
  constructor(
    private readonly retrievalService: RetrievalService,
    private readonly documentRepository: DocumentRepository,
    private readonly model: LanguageModel
  ) {}

  async streamAnswer(organizationId: string, query: string, knowledgeBaseId?: string) {
    const retrieved = await this.retrievalService.retrieve(organizationId, query, {
      limit: 15,
      knowledgeBaseId,
    });

    const topScore = retrieved[0]?.similarityScore ?? 0;
    if (topScore < MIN_SIMILARITY_THRESHOLD) {
      return {
        hasContext: false,
        answerStream: null,
        citations: [],
      };
    }

    const selectedChunks = selectChunksWithinBudget(retrieved, CONTEXT_TOKEN_BUDGET);
    const prompt = buildRagPrompt(query, selectedChunks);

    const result = streamText({ model: this.model, prompt });

    const citations = await this.buildCitations(organizationId, selectedChunks);
    return {
      hasContext: true,
      answerStream: result.textStream,
      citations,
    };
  }

  private async buildCitations(organizationId: string, chunks: RetrievedChunk[]) {
    const documentIds = [...new Set(chunks.map((c) => c.documentId))];
    const documents = await Promise.all(
      documentIds.map((id) => this.documentRepository.findById(id, organizationId))
    );
    const titleById = new Map(documents.filter(Boolean).map((d) => [d!.id, d!.title]));
    return chunks.map((chunk) => ({
      documentId: chunk.documentId,
      documentTitle: titleById.get(chunk.documentId) ?? 'Unknown document',
      chunkContent: chunk.content,
      similarityScore: chunk.similarityScore,
    }));
  }
}
