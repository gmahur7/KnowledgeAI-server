import { generateObject, type LanguageModel } from 'ai';
import z from 'zod';
import { type AgentState } from './agent-state.js';

const critiqueSchema = z.object({
  approved: z.boolean(),
  feedback: z
    .string()
    .describe("If not approved, specific, actionable feedback on what's missing or wrong"),
  faithfulness: z
    .enum(['fully_grounded', 'partially_grounded', 'unsupported'])
    .describe('Whether every claim in the answer is actually traceable to the provided context'),
});

export function createReflectionAgent(model: LanguageModel) {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const startedAt = Date.now();

    const contextBlock = state.retrievedContext
      .map((chunk, i) => `[SOURCE: ${i + 1}]\n${chunk.content}`)
      .join('\n\n---\n\n');

    const { object } = await generateObject({
      model,
      schema: critiqueSchema,
      prompt: `You are a strict reviewer. Given the original goal, the context that was
        available, and a draft answer, evaluate whether the answer:
        1. Actually addresses the goal
        2. Contains ONLY claims that are supported by the context (flag anything
        that looks like it came from the model's general knowledge instead)
        3. Is complete given what the context actually contains

        Goal: ${state.goal}

        <context>
        ${contextBlock}
        </context>

        Draft answer: ${state.reasoningOutput}`,
    });

    const iterationCount = state.iterationCount + 1;
    const needsRevision = !object?.approved && object?.faithfulness !== 'unsupported';

    return {
      needsRevision,
      iterationCount,
      finalAnswer: needsRevision ? null : state.reasoningOutput,
      executionLog: [
        {
          agentName: 'reflection',
          input: state.reasoningOutput,
          output: object,
          timestampMs: startedAt,
        },
      ],
    };
  };
}
