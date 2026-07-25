import { UnsupportedFileTypeError } from "../../shared/errors/http-errors.js";
import type { TextExtractor } from "./TextExtractor.js";

export class TextExtractorRegistry {
  constructor(private readonly extractors: TextExtractor[]) {}

  getExtractor(mimeType: string): TextExtractor {
    const extractor = this.extractors.find((e) => e.supports(mimeType));
    if (!extractor) {
      throw new UnsupportedFileTypeError(mimeType);
    }
    return extractor;
  }
}