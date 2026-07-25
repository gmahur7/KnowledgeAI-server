import type { Document as PrismaDocument } from "../../generated/prisma/client.js";

export type Document = PrismaDocument;

export interface CreateDocumentInput {
  knowledgeBaseId: string;
  organizationId: string;
  title: string;
  sourceFileKey: string;
  mimeType: string;
  fileSizeBytes: number;
}