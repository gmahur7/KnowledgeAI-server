import type { Queue } from 'bullmq';
import type { DocumentRepository } from './document.repository.js';
import type { DocumentProcessingJobData } from '../../infra/queue/document-processing.queue.js';
import { NotFoundError } from '../../shared/errors/not-found.js';
import type { Document } from './document.types.js';
import type { B2Service } from '../file-storage/b2.service.js';

export class DocumentIngestionService {
  constructor(
    private readonly documentRepository: DocumentRepository,
    private readonly b2Service: B2Service,
    private readonly processingQueue: Queue<DocumentProcessingJobData>
  ) {}

  async ingest(
    organizationId: string,
    knowledgeBaseId: string,
    file: { buffer: Buffer; originalName: string; mimeType: string }
  ) {
    const stored = await this.b2Service.uploadFile({
      buffer: file.buffer,
      originalName: file.originalName,
      mimeType: file.mimeType,
    });

    const document = await this.documentRepository.create({
      knowledgeBaseId,
      organizationId,
      title: file.originalName,
      sourceFileKey: stored.key,
      mimeType: file.mimeType,
      fileSizeBytes: file.buffer.length,
    });

    await this.processingQueue.add('process-document', {
      documentId: document.id,
      organizationId,
    });

    return document;
  }

  async getStatus(organizationId: string, documentId: string): Promise<Document> {
    const document = await this.documentRepository.findById(documentId, organizationId);
    if (!document) {
      throw new NotFoundError('Document');
    }
    return document;
  }
}
