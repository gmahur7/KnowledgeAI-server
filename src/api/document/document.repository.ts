import { prisma } from "../../infra/database/prisma.js";
import type { CreateDocumentInput, Document } from "./document.types.js";

export class DocumentRepository {
  async create({ sourceFileKey, ...data }: CreateDocumentInput): Promise<Document> {
    return await prisma.document.create({
      data: { ...data, sourceUrl: sourceFileKey },
    });
  }

  async findById(id: string, organizationId: string): Promise<Document | null> {
    return await prisma.document.findFirst({
      where: { id, organizationId, isDeleted: false },
    });
  }

  async updateStatus(
    id: string,
    organizationId: string,
    status: Document["status"],
    failureReason?: string,
  ): Promise<void> {
    await prisma.document.updateMany({
      where: { id, organizationId, isDeleted: false },
      data: { status, failureReason: failureReason ?? null },
    });
  }
}

const documentRepository = new DocumentRepository();
export default documentRepository;
