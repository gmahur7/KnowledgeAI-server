import { generateText, stepCountIs, tool } from 'ai';
import type { LanguageModel } from 'ai';
import type { AgentTool } from './tools/tools.interface.js';
import type { AgentState } from './agent-state.js';

export type AgentToolFactory = (state: AgentState) => AgentTool[];

const MAX_TOOL_STEPS = 5;

function toSdkTools(tools: AgentTool[]) {
  return Object.fromEntries(
    tools.map((t) => [
      t.name,
      tool({
        description: t.description,
        inputSchema: t.parameters,
        execute: (params) => t.execute(params),
      }),
    ])
  );
}

export function createReasoningAgent(model: LanguageModel, buildTools: AgentToolFactory) {
  return async (state: AgentState): Promise<Partial<AgentState>> => {
    const startedAt = Date.now();
    const contextBlock = state.retrievedContext
      .map((c, i) => `[SOURCE ${i + 1}]\n${c.content}`)
      .join('\n\n---\n\n');

    const { text, steps } = await generateText({
      model,
      tools: toSdkTools(buildTools(state)),
      stopWhen: stepCountIs(MAX_TOOL_STEPS),
      prompt: `Answer the goal using the context below. If you need a calculation
or additional information not present in the context, use the available tools.

Goal: ${state.goal}

<context>
${contextBlock}
</context>`,
    });

    return {
      reasoningOutput: text,
      needsRevision: false,
      executionLog: [
        {
          agentName: 'reasoning',
          input: state.goal,
          output: {
            text,
            toolCallsUsed: steps.flatMap((s) => s.toolCalls.map((c) => c.toolName)),
          },
          timestampMs: startedAt,
        },
      ],
    };
  };
}
