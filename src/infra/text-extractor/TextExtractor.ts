export interface TextExtractor {
  supports(mimeType: string): boolean;
  extract(fileBuffer: Buffer): Promise<string>;
}