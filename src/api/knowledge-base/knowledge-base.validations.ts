import { z } from "zod";

export const kbProjectIdParamsSchema = z.object({
  projectId: z.string().uuid("A valid project id is required"),
});

export type KbProjectIdParams = z.infer<typeof kbProjectIdParamsSchema>;

export const knowledgeBaseIdParamsSchema = z.object({
  id: z.string().uuid("A valid knowledge base id is required"),
});

export type KnowledgeBaseIdParams = z.infer<typeof knowledgeBaseIdParamsSchema>;

export const createKnowledgeBaseSchema = z.object({
  name: z.string().trim().min(1, "Knowledge base name is required").max(120),
});

export type CreateKnowledgeBaseBody = z.infer<typeof createKnowledgeBaseSchema>;

export const updateKnowledgeBaseSchema = z.object({
  name: z.string().trim().min(1, "Knowledge base name is required").max(120),
});

export type UpdateKnowledgeBaseBody = z.infer<typeof updateKnowledgeBaseSchema>;

export const listKnowledgeBasesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListKnowledgeBasesQuery = z.infer<
  typeof listKnowledgeBasesQuerySchema
>;
