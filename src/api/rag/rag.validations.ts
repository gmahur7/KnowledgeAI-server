import { z } from "zod";

export const ragQuerySchema = z.object({
  query: z.string().trim().min(1, "A query is required").max(2000),
  knowledgeBaseId: z.string().uuid("A valid knowledge base id is required").optional(),
  mode: z.enum(["fast", "agent"]).default("fast"),
});

export type RagQueryBody = z.infer<typeof ragQuerySchema>;
