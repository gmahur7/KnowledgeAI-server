export interface TextChunk {
    content: string;
    chunkIndex: number;
    startOffset:number;
    endOffset:number;
}

export interface SimilarChunkResult {
  id: string;
  documentId: string;
  content: string;
  similarityScore: number;
  chunkIndex: number;
}