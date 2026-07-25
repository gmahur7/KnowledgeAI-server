export interface Batch {
  items: {
    index: number;
    text: string;
  }[];
}

export function planBatches(
  texts: string[],
  maxItemsPerBatch: number,
  maxTokensPerBatch: number,
  estimateTokens: (text: string) => number
): Batch[] {
  const batches: Batch[] = [];
  let currentBatch: Batch = { items: [] };
  let currentTokens = 0;

  texts.forEach((text, index) => {
    const tokens = estimateTokens(text);

    const wouldExceedItems = currentBatch.items.length + 1 > maxItemsPerBatch;
    const wouldExceedTokens = currentTokens + tokens > maxTokensPerBatch;

    if ((wouldExceedItems || wouldExceedTokens) && currentBatch.items.length > 0) {
      batches.push(currentBatch);
      currentBatch = { items: [] };
      currentTokens = 0;
    }

    currentBatch.items.push({ index, text });
    currentTokens += tokens;
  });

  if (currentBatch.items.length > 0) {
    batches.push(currentBatch);
  }

  return batches;
}
