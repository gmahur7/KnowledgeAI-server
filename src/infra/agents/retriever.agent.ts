import type { RetrievalService } from '../../api/rag/retrieval.service.js';
import { type AgentState } from './agent-state.js';

export function createRetrieverAgent(retrievalService: RetrievalService) {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const startedAt = Date.now();
    const currentSubtask = state.subtasks[state.currentSubTaskIndex] ?? state.goal;

    const chunks = await retrievalService.retrieve(state.organizationId, currentSubtask, {
      limit: 10,
    });
    return {
      retrievedContext: [...state.retrievedContext, ...chunks],
      executionLog: [
        {
          agentName: 'retriever',
          input: currentSubtask,
          output: chunks.length,
          timestampMs: startedAt,
        },
      ],
    };
  };
}
