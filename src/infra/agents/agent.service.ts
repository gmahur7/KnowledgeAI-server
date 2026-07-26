import type { LanguageModel } from 'ai';
import type { RetrievalService } from '../../api/rag/retrieval.service.js';
import { buildAgentGraph } from './agent-graph.js';
import { createPlannerAgent } from './planner.agent.js';
import { createRetrieverAgent } from './retriever.agent.js';
import { createReasoningAgent } from './reasoning.agent.js';
import { createReflectionAgent } from './reflection.agent.js';
import { calculatorTool } from './tools/calculator.tool.js';
import { createKnowledgeBaseLookupTool } from './tools/knowledge-base-lookup.tool.js';
import type { AgentExecutionStep, AgentState } from './agent-state.js';

export interface AgentRunResult {
  answer: string | null;
  approved: boolean;
  iterationCount: number;
  executionLog: AgentExecutionStep[];
}

export type AgentProgressEvent =
  | { type: 'step'; node: 'planner'; subtasks: string[] }
  | { type: 'step'; node: 'retriever'; retrievedChunks: number }
  | { type: 'step'; node: 'reasoning'; attempt: number }
  | { type: 'step'; node: 'reflection'; approved: boolean; iterationCount: number }
  | { type: 'final'; answer: string | null; approved: boolean; iterationCount: number };

export class AgentService {
  private readonly graph;

  constructor(retrievalService: RetrievalService, model: LanguageModel) {
    this.graph = buildAgentGraph({
      planner: createPlannerAgent(model),
      retriever: createRetrieverAgent(retrievalService),
      reasoning: createReasoningAgent(model, (state) => [
        calculatorTool,
        createKnowledgeBaseLookupTool(retrievalService, state.organizationId),
      ]),
      reflection: createReflectionAgent(model),
    });
  }

  async run(organizationId: string, goal: string): Promise<AgentRunResult> {
    const finalState = await this.graph.invoke({ organizationId, goal });

    return {
      answer: finalState.finalAnswer ?? finalState.reasoningOutput,
      approved: finalState.finalAnswer !== null,
      iterationCount: finalState.iterationCount,
      executionLog: finalState.executionLog,
    };
  }

  async *runStream(
    organizationId: string,
    goal: string
  ): AsyncGenerator<AgentProgressEvent> {
    const stream = await this.graph.stream(
      { organizationId, goal },
      { streamMode: 'updates' }
    );

    let reasoningAttempts = 0;
    let lastDraft: string | null = null;
    let finalAnswer: string | null = null;
    let iterationCount = 0;

    for await (const chunk of stream) {
      for (const [node, update] of Object.entries(
        chunk as Record<string, Partial<AgentState>>
      )) {
        if (node === 'planner') {
          yield { type: 'step', node: 'planner', subtasks: update.subtasks ?? [] };
        } else if (node === 'retriever') {
          yield {
            type: 'step',
            node: 'retriever',
            retrievedChunks: update.retrievedContext?.length ?? 0,
          };
        } else if (node === 'reasoning') {
          reasoningAttempts += 1;
          lastDraft = update.reasoningOutput ?? lastDraft;
          yield { type: 'step', node: 'reasoning', attempt: reasoningAttempts };
        } else if (node === 'reflection') {
          iterationCount = update.iterationCount ?? iterationCount;
          finalAnswer = update.finalAnswer ?? finalAnswer;
          yield {
            type: 'step',
            node: 'reflection',
            approved: update.finalAnswer != null,
            iterationCount,
          };
        }
      }
    }

    yield {
      type: 'final',
      answer: finalAnswer ?? lastDraft,
      approved: finalAnswer !== null,
      iterationCount,
    };
  }
}
