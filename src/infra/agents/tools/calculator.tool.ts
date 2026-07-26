import z from 'zod';
import { type AgentTool } from './tools.interface.js';
import { evaluate } from 'mathjs';

const calculatorParams = z.object({
  expression: z
    .string()
    .describe("A mathematical expression, e.g. '1500000 * 0.15' or 'sqrt(144)'"),
});

export const calculatorTool: AgentTool<z.infer<typeof calculatorParams>, { result: number }> = {
  name: 'calculator',
  description:
    'Evaluates a mathematical expression. Use this for any arithmetic, percentages, or numeric comparisons instead of computing them yourself — you are prone to arithmetic errors.',
  parameters: calculatorParams,
  execute: async ({ expression }) => {
    try {
      const result: unknown = await evaluate(expression);
      if (typeof result !== "number" || !Number.isFinite(result)) {
        throw new Error('Expression did not evaluate to a finite number');
      }
      return { result };
    } catch {
      throw new Error(`Could not evaluate expression: ${expression}`);
    }
  },
};
