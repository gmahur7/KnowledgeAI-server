import type { KnowledgeBase as PrismaKnowledgeBase } from "../../generated/prisma/client.js";

export type KnowledgeBase = PrismaKnowledgeBase;

export interface CreateKnowledgeBaseInput {
  projectId: string;
  name: string;
}

export interface UpdateKnowledgeBaseInput {
  name: string;
}

export interface ListKnowledgeBasesInput {
  projectId: string;
  page: number;
  pageSize: number;
}
