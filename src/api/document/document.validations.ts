import { z } from "zod";

export const uploadDocumentParamsSchema = z.object({
  knowledgeBaseId: z.string().uuid("A valid knowledge base id is required"),
});

export type UploadDocumentParams = z.infer<typeof uploadDocumentParamsSchema>;

export const documentIdParamsSchema = z.object({
  documentId: z.string().uuid("A valid document id is required"),
});

export type DocumentIdParams = z.infer<typeof documentIdParamsSchema>;
