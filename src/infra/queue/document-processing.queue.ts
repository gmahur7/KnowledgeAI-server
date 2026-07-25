import type { Redis } from 'ioredis';
import  { Queue } from 'bullmq';

export interface DocumentProcessingJobData {
  documentId: string;
  organizationId: string;
}

export function createDocumentProcessingQueue(connection: Redis): Queue<DocumentProcessingJobData> {
  return new Queue<DocumentProcessingJobData>('document-processing', {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: { age: 24 * 3600 },
      removeOnFail: false,
    },
  });
}
