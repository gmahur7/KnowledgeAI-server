const CHARS_PER_TOKEN_ESTIMATE = 4;

export function selectChunksWithinBudget<T extends { content: string }>(
  chunks: T[],
  maxTokenBudget: number
): T[] {
  const selected: T[] = [];
  let usedTokens = 0;

  for (const chunk of chunks) {
    const estimatedTokens = Math.ceil(chunk.content.length / CHARS_PER_TOKEN_ESTIMATE);
    if (usedTokens + estimatedTokens > maxTokenBudget) {
      break;
    }
    selected.push(chunk);
    usedTokens += estimatedTokens;
  }

  return selected;
}
