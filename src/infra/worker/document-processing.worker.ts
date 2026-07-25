import { Worker } from "bullmq";
import type { DocumentProcessingJobData } from "../queue/document-processing.queue.js";
import type {Redis} from "ioredis";
import type { DocumentRepository } from "../../api/document/document.repository.js";
import type { TextExtractorRegistry } from "../text-extractor/TextExtractorStrategy.js";
import type { B2Service } from "../../api/file-storage/b2.service.js";
import type { RecursiveTextSplitter } from "../chunking/recursive-text-splitter.js";
import type { ChunkRepository } from "../chunking/chunking.repository.js";
import type { EmbeddingProvider } from "../embeddings/embedding-provider.interface.js";
import { planBatches } from "../embeddings/batch-planner.js";

const CHARS_PER_TOKEN_ESTIMATE = 4;
const estimateTokens = (text: string): number =>
  Math.ceil(text.length / CHARS_PER_TOKEN_ESTIMATE);

export function createDocumentProcessingWorker(
  connection: Redis,
  deps: {
    documentRepository: DocumentRepository;
    fileStorage: B2Service;
    extractorRegistry: TextExtractorRegistry;
    textSplitter: RecursiveTextSplitter;
    chunkRepository: ChunkRepository;
    embeddingProvider: EmbeddingProvider;
  },
): Worker<DocumentProcessingJobData> {
  return new Worker<DocumentProcessingJobData>(
    "document-processing",
    async (job) => {
      const { documentId, organizationId } = job.data;

      const document = await deps.documentRepository.findById(documentId, organizationId);
      if (!document) {
        // Document was deleted between enqueue and processing — not a
        // retryable error, just log and stop.
        return;
      }

      await deps.documentRepository.updateStatus(documentId, organizationId, "PROCESSING");

      try {
        const fileBuffer = await deps.fileStorage.downloadFile(document.sourceUrl ?? "");
        const extractor = deps.extractorRegistry.getExtractor(document.mimeType);
        const text = await extractor.extract(fileBuffer);
        const chunks = deps.textSplitter.split(text);

        // Embed every chunk. Batches respect the provider's per-request item and
        // token limits; results are keyed back to each chunk by its original index.
        const embeddings = await embedChunks(
          deps.embeddingProvider,
          chunks.map((chunk) => chunk.content),
        );

        await deps.chunkRepository.deleteAllForDocument(documentId, organizationId);
        await deps.chunkRepository.createMany(
          chunks.map((chunk, index) => ({
            documentId,
            organizationId,
            content: chunk.content,
            chunkIndex: chunk.chunkIndex,
            embedding: embeddings[index],
          })),
        );

        await deps.documentRepository.updateStatus(documentId, organizationId, "READY");
      } catch (error) {
        await deps.documentRepository.updateStatus(
          documentId,
          organizationId,
          "FAILED",
          error instanceof Error ? error.message : "Unknown processing error",
        );
        throw error; // re-throw so BullMQ counts this as a failed attempt and retries per config
      }
    },
    { connection, concurrency: 5 }, // process up to 5 documents in parallel per worker process
  );
}

/**
 * Embed `texts` while honouring the provider's per-request item/token limits,
 * returning one vector per input in the original order. An empty input yields an
 * empty array, so documents that produced no chunks skip the embedding call.
 */
async function embedChunks(
  provider: EmbeddingProvider,
  texts: string[],
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const batches = planBatches(
    texts,
    provider.maxBatchItems,
    provider.maxBatchTokens,
    estimateTokens,
  );

  const embeddings = new Array<number[]>(texts.length);
  for (const batch of batches) {
    const vectors = await provider.embedBatch(batch.items.map((item) => item.text));
    batch.items.forEach((item, i) => {
      embeddings[item.index] = vectors[i]!;
    });
  }

  return embeddings;
}