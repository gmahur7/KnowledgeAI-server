import type { TextChunk } from './chunking.types.js';

interface SplitterConfig {
  maxChunkTokens: number;
  overlapTokens: number;
}

const CHARS_PER_TOKEN_ESTIMATE = 4;

export class RecursiveTextSplitter {
  constructor(private readonly config: SplitterConfig) {}

  split(text: string): TextChunk[] {
    const maxChars = this.config.maxChunkTokens * CHARS_PER_TOKEN_ESTIMATE;
    const overlapChars = this.config.overlapTokens * CHARS_PER_TOKEN_ESTIMATE;

    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    const chunks: TextChunk[] = [];
    let currentChunk = '';
    let currentStartOffset = 0;

    for (const paragraph of paragraphs) {
      const candidateChunk = currentChunk ? `${currentChunk}\n\n${paragraph}` : paragraph;
      if (candidateChunk.length > maxChars && currentChunk.length > 0) {
        chunks.push({
          content: currentChunk,
          chunkIndex: chunks.length,
          startOffset: currentStartOffset,
          endOffset: currentStartOffset + currentChunk.length,
        });

        const overlapText = currentChunk.slice(-overlapChars);
        currentStartOffset = currentStartOffset + currentChunk.length - overlapText.length;
        currentChunk = overlapText ? `${overlapText}\n\n${paragraph}` : paragraph;
      } else {
        currentChunk = candidateChunk;
      }
    }

    if (currentChunk.trim().length > 0) {
      chunks.push({
        content: currentChunk,
        chunkIndex: chunks.length,
        startOffset: currentStartOffset,
        endOffset: currentStartOffset + currentChunk.length,
      });
    }
    return chunks.flatMap((chunk) =>
      chunk.content.length > maxChars ? this.hardSplit(chunk, maxChars, overlapChars) : [chunk]
    );
  }

  private hardSplit(chunk: TextChunk, maxChars: number, overlapChars: number): TextChunk[] {
    const pieces: TextChunk[] = [];
    let offset = 0;
    while (offset < chunk.content.length) {
      const end = Math.min(offset + maxChars, chunk.content.length);
      pieces.push({
        content: chunk.content.slice(offset, end),
        chunkIndex: chunk.chunkIndex + pieces.length,
        startOffset: chunk.startOffset + offset,
        endOffset: chunk.startOffset + end,
      });
      offset += maxChars - overlapChars;
    }
    return pieces;
  }
}
