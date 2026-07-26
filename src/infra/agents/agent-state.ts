import { Annotation } from '@langchain/langgraph';
import type { RetrievedChunk } from '../../api/rag/retrieval.service.js';

/**
 * LangGraph state schema for the agent graph. Each channel declares how
 * concurrent/successive writes are reconciled: the scalar channels keep the
 * last write, while `executionLog` accumulates so every node can append its
 * trace without clobbering earlier steps.
 *
 * This annotation is the single source of truth for the state shape — the
 * `AgentState` type below is derived from it, so the graph and the node
 * implementations can't drift apart.
 */
export const AgentAnnotation = Annotation.Root({
  organizationId: Annotation<string>(),
  goal: Annotation<string>(),
  subtasks: Annotation<string[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  currentSubTaskIndex: Annotation<number>({
    reducer: (_prev, next) => next,
    default: () => 0,
  }),
  retrievedContext: Annotation<RetrievedChunk[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  reasoningOutput: Annotation<string | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  finalAnswer: Annotation<string | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  needsRevision: Annotation<boolean>({
    reducer: (_prev, next) => next,
    default: () => false,
  }),
  iterationCount: Annotation<number>({
    reducer: (prev, next) => next ?? prev,
    default: () => 0,
  }),
  executionLog: Annotation<AgentExecutionStep[]>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
});

export type AgentState = typeof AgentAnnotation.State;

/** A partial state returned by a node to merge into the graph state. */
export type AgentStateUpdate = typeof AgentAnnotation.Update;

export interface AgentExecutionStep {
  agentName: string;
  input: unknown;
  output: unknown;
  timestampMs: number;
}
