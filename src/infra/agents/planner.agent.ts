import { generateObject, type LanguageModel } from 'ai';
import z from 'zod';
import { type AgentState } from './agent-state.js';

const planSchema = z.object({
  subtasks: z.array(z.string()).min(1).max(5),
});

export function createPlannerAgent(model: LanguageModel) {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const startedAt = Date.now();

    const { object } = await generateObject({
      model,
      schema: planSchema,
      prompt: `Break the following user goal into 1-5 concrete, ordered subtasks
that a retrieval-and-reasoning system could execute one at a time.
If the goal is simple enough to answer with a single retrieval, return exactly one subtask.

Goal: ${state.goal}`,
    });

    return {
      subtasks: object.subtasks,
      currentSubTaskIndex: 0,
      executionLog: [
        {
          agentName: 'planner',
          input: state.goal,
          output: object.subtasks,
          timestampMs: startedAt,
        },
      ],
    };
  };
}
