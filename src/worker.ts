import { Redis } from "ioredis";

import { env } from "./config/env.js";
import { logger } from "./infra/logging/logger.js";
import { prisma, checkPrismaConnection } from "./infra/database/prisma.js";
import { pgPool } from "./infra/database/postgres.js";
import { b2Client, destroyB2Client } from "./infra/storage/b2-client.js";
import { B2Service } from "./api/file-storage/b2.service.js";
import { DocumentRepository } from "./api/document/document.repository.js";
import { ChunkRepository } from "./infra/chunking/chunking.repository.js";
import { RecursiveTextSplitter } from "./infra/chunking/recursive-text-splitter.js";
import { TextExtractorRegistry } from "./infra/text-extractor/TextExtractorStrategy.js";
import { PdfExtractor } from "./infra/text-extractor/pdf-text.extractor.js";
import { PlainTextExtractor } from "./infra/text-extractor/plain-text.extractor.js";
import { createEmbeddingProvider } from "./infra/embeddings/embedding-provider.factory.js";
import { createDocumentProcessingWorker } from "./infra/worker/document-processing.worker.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

/**
 * Background worker process. Drains the `document-processing` queue: download →
 * extract text → chunk → embed → persist. Runs separately from the HTTP server
 * so a stuck or crashing job can't take the API down with it.
 */
async function bootstrap(): Promise<void> {
  const dbOk = await checkPrismaConnection();
  if (!dbOk) {
    logger.fatal("Worker startup: database check failed; aborting");
    await closeResources();
    process.exit(1);
  }

  // BullMQ workers require a blocking connection with `maxRetriesPerRequest`
  // set to null; the shared app Redis client uses a finite value, so the worker
  // gets its own connection.
  const connection = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });

  const fileStorage = new B2Service(b2Client, {
    bucketName: env.B2_BUCKET_NAME,
    endpoint: env.B2_ENDPOINT,
    presignTtlSeconds: env.B2_PRESIGN_TTL,
  });

  const worker = createDocumentProcessingWorker(connection, {
    documentRepository: new DocumentRepository(),
    fileStorage,
    extractorRegistry: new TextExtractorRegistry([
      new PdfExtractor(),
      new PlainTextExtractor(),
    ]),
    textSplitter: new RecursiveTextSplitter({
      maxChunkTokens: 512,
      overlapTokens: 64,
    }),
    chunkRepository: new ChunkRepository(),
    embeddingProvider: createEmbeddingProvider(),
  });

  worker.on("completed", (job) =>
    logger.info({ jobId: job.id, documentId: job.data.documentId }, "Document processed")
  );
  worker.on("failed", (job, err) =>
    logger.error(
      { jobId: job?.id, documentId: job?.data.documentId, err },
      "Document processing failed"
    )
  );

  logger.info("📄 Document-processing worker started");

  registerProcessHandlers(worker, connection);
}

function registerProcessHandlers(
  worker: ReturnType<typeof createDocumentProcessingWorker>,
  connection: Redis
): void {
  let shuttingDown = false;

  const shutdown = async (signal: string, exitCode = 0): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;

    logger.info({ signal }, "Worker graceful shutdown initiated");

    const forceTimer = setTimeout(() => {
      logger.fatal("Worker shutdown timed out; forcing exit");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceTimer.unref();

    try {
      // Stop pulling new jobs and let in-flight jobs finish.
      await worker.close();
      await connection.quit();
      await closeResources();

      clearTimeout(forceTimer);
      logger.info("Worker graceful shutdown complete");
      process.exit(exitCode);
    } catch (error) {
      logger.fatal({ err: error }, "Error during worker shutdown");
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  process.on("uncaughtException", (error) => {
    logger.fatal({ err: error }, "Worker uncaught exception");
    void shutdown("uncaughtException", 1);
  });

  process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, "Worker unhandled promise rejection");
    void shutdown("unhandledRejection", 1);
  });
}

async function closeResources(): Promise<void> {
  await Promise.allSettled([prisma.$disconnect(), pgPool.end()]);
  destroyB2Client();
}

void bootstrap();
