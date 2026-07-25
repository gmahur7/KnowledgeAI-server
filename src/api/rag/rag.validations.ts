import { z } from "zod";

export const ragQuerySchema = z.object({
  query: z.string().trim().min(1, "A query is required").max(2000),
  // Optional: scope retrieval to a single knowledge base. Omit to search the
  // whole organization.
  knowledgeBaseId: z.string().uuid("A valid knowledge base id is required").optional(),
});

export type RagQueryBody = z.infer<typeof ragQuerySchema>;
