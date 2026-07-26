import { StateGraph, START, END } from '@langchain/langgraph';
import { AgentAnnotation, type AgentState, type AgentStateUpdate } from './agent-state.js';

const MAX_ITERATIONS = 3;

export function buildAgentGraph(node: {
  planner: (state: AgentState) => Promise<AgentStateUpdate>;
  retriever: (state: AgentState) => Promise<AgentStateUpdate>;
  reasoning: (state: AgentState) => Promise<AgentStateUpdate>;
  reflection: (state: AgentState) => Promise<AgentStateUpdate>;
}) {
  const graph = new StateGraph(AgentAnnotation)
    .addNode('planner', node.planner)
    .addNode('retriever', node.retriever)
    .addNode('reasoning', node.reasoning)
    .addNode('reflection', node.reflection);

  graph.addEdge(START, 'planner');
  graph.addEdge('planner', 'retriever');
  graph.addEdge('retriever', 'reasoning');
  graph.addEdge('reasoning', 'reflection');

  graph.addConditionalEdges(
    'reflection',
    (state: AgentState) => {
      if (!state.needsRevision) {
        return 'end';
      }
      if (state.iterationCount >= MAX_ITERATIONS) {
        return 'end';
      }
      return 'retry';
    },
    {
      retry: 'reasoning',
      end: END,
    }
  );

  return graph.compile();
}
