export interface EmbeddingProvider {
  readonly modelName: string;
  readonly dimensions: number;    
  readonly maxBatchItems: number;
  readonly maxBatchTokens: number;

  embedBatch(texts: string[]): Promise<number[][]>;
}