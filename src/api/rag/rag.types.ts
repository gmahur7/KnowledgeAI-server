export interface Citation {
  documentId: string;
  documentTitle: string;
  chunkContent: string;
  similarityScore: number;
}

export interface RagAnswer {
  answer: string;
  citations: Citation[];
  hasContext: boolean; // false = the hallucination guard fired, no LLM call was made
}