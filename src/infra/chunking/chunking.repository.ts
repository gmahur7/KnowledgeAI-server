import { randomUUID } from 'node:crypto';

import { Prisma } from '../../generated/prisma/client.js';
import { env } from '../../config/env.js';
import { prisma } from '../../infra/database/prisma.js';
import type { SimilarChunkResult } from './chunking.types.js';

/** Width of the pgvector `embedding` column; providers are padded up to it. */
const EMBEDDING_DIMENSIONS = env.EMBEDDING_DIMENSIONS;

export interface CreateChunkInput {
  documentId: string;
  organizationId: string;
  content: string;
  chunkIndex: number;
  embedding?: number[];
}

export class ChunkRepository {
  async createMany(chunks: CreateChunkInput[]): Promise<number> {
    if (chunks.length === 0) {
      return 0;
    }

    const rows = chunks.map(
      (chunk) =>
        Prisma.sql`(${randomUUID()}, ${chunk.documentId}, ${chunk.organizationId}, ${chunk.content}, ${chunk.chunkIndex}, ${this.toVector(chunk.embedding)})`
    );

    return await prisma.$executeRaw`
      INSERT INTO "chunks" ("id", "documentId", "organizationId", "content", "chunkIndex", "embedding")
      VALUES ${Prisma.join(rows)}
    `;
  }

  private toVector(embedding: number[] | undefined): Prisma.Sql {
    if (!embedding) {
      return Prisma.sql`NULL`;
    }
    if (embedding.length !== EMBEDDING_DIMENSIONS) {
      throw new Error(
        `Embedding must have ${EMBEDDING_DIMENSIONS} dimensions, received ${embedding.length}`
      );
    }
    return Prisma.sql`${`[${embedding.join(',')}]`}::vector`;
  }

  async deleteAllForDocument(documentId: string, organizationId: string): Promise<number> {
    const { count } = await prisma.chunk.deleteMany({
      where: { documentId, organizationId },
    });
    return count;
  }

  async createManyWithEmbeddings(
    chunks: {
      documentId: string;
      organizationId: string;
      content: string;
      chunkIndex: number;
      embedding: number[];
    }[]
  ): Promise<void> {
    if (chunks.length === 0) return;

    const values = chunks.map(
      (c) =>
        `('${randomUUID()}', '${c.documentId}', '${c.organizationId}', ${c.content}, ${c.chunkIndex}, '${JSON.stringify(c.embedding)}'::vector, now())`
    );

    await prisma.$executeRawUnsafe(`
    INSERT INTO chunks (id, document_id, organization_id, content, chunk_index, embedding, created_at)
    VALUES ${values.join(',')}
  `);
  }

  async findSimilar(
    organizationId: string,
    queryEmbedding: number[],
    options: { limit: number; minSimilarity?: number; knowledgeBaseId?: string }
  ): Promise<SimilarChunkResult[]> {
    if (queryEmbedding.length !== EMBEDDING_DIMENSIONS) {
      throw new Error(
        `Query embedding must have ${EMBEDDING_DIMENSIONS} dimensions, received ${queryEmbedding.length}`
      );
    }

    const embeddingLiteral = `[${queryEmbedding.join(',')}]`;
    const minSimilarity = options.minSimilarity ?? 0;

    const knowledgeBaseFilter = options.knowledgeBaseId
      ? Prisma.sql`AND "documentId" IN (
          SELECT "id" FROM "documents" WHERE "knowledgeBaseId" = ${options.knowledgeBaseId}
        )`
      : Prisma.empty;

    return await prisma.$queryRaw<SimilarChunkResult[]>`
      SELECT
        "id",
        "documentId",
        "content",
        "chunkIndex",
        1 - ("embedding" <=> ${embeddingLiteral}::vector) AS "similarityScore"
      FROM "chunks"
      WHERE "organizationId" = ${organizationId}
        AND "documentId" IN (SELECT "id" FROM "documents" WHERE "isDeleted" = false)
        ${knowledgeBaseFilter}
        AND 1 - ("embedding" <=> ${embeddingLiteral}::vector) >= ${minSimilarity}
      ORDER BY "embedding" <=> ${embeddingLiteral}::vector
      LIMIT ${options.limit}
    `;
  }
}
