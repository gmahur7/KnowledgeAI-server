import z from 'zod';
import type { RetrievalService } from '../../../api/rag/retrieval.service.js';
import { type AgentTool } from './tools.interface.js';

const knowledgeBaseLookupParams = z.object({
  query: z.string().describe('A specific, focused search query for the knowledge base'),
  knowledgeBaseId: z
    .string()
    .optional()
    .describe('Restrict the search to a specific knowledge base, if known'),
});

export function createKnowledgeBaseLookupTool(
  retrievalService: RetrievalService,
  organizationId: string
): AgentTool<z.infer<typeof knowledgeBaseLookupParams>> {
  return {
    name: 'search_knowledge_base',
    description:
      "Searches the organization's knowledge base for information relevant to a query. Use this when you need additional information not already in your current context.",
    parameters: knowledgeBaseLookupParams,
    execute: async ({ query, knowledgeBaseId }) => {
      const chunks = await retrievalService.retrieve(organizationId, query, {
        limit: 5,
        knowledgeBaseId,
      });
      return { chunks: chunks.map((c) => ({ content: c.content, score: c.similarityScore })) };
    },
  };
}
