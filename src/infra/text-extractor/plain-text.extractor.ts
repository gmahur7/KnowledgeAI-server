import type { TextExtractor } from "./TextExtractor.js";

export class PlainTextExtractor implements TextExtractor{
  supports(mimeType: string): boolean {
    return mimeType === 'text/plain';
  }

  extract(fileBuffer: Buffer): Promise<string> {
    return Promise.resolve(fileBuffer.toString('utf-8'));
  }
}