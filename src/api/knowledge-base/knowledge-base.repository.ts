import { prisma } from "../../infra/database/prisma.js";
import type {
  CreateKnowledgeBaseInput,
  KnowledgeBase,
  ListKnowledgeBasesInput,
  UpdateKnowledgeBaseInput,
} from "./knowledge-base.types.js";

export class KnowledgeBaseRepository {
  async create(input: CreateKnowledgeBaseInput): Promise<KnowledgeBase> {
    return await prisma.knowledgeBase.create({ data: input });
  }

  /**
   * A knowledge base scoped to an organization via its project. Knowledge bases
   * carry no `organizationId` of their own, so tenancy is enforced through the
   * `project.organizationId` relation — a mismatched org yields null, not a leak.
   */
  async findByIdInOrganization(
    id: string,
    organizationId: string,
  ): Promise<KnowledgeBase | null> {
    return await prisma.knowledgeBase.findFirst({
      where: {
        id,
        isDeleted: false,
        project: { organizationId, isDeleted: false },
      },
    });
  }

  async listByProject({
    projectId,
    page,
    pageSize,
  }: ListKnowledgeBasesInput): Promise<{
    items: KnowledgeBase[];
    totalItems: number;
  }> {
    const where = { projectId, isDeleted: false };

    const [items, totalItems] = await Promise.all([
      prisma.knowledgeBase.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.knowledgeBase.count({ where }),
    ]);

    return { items, totalItems };
  }

  async update(
    id: string,
    data: UpdateKnowledgeBaseInput,
  ): Promise<KnowledgeBase> {
    return await prisma.knowledgeBase.update({ where: { id }, data });
  }

  /** Soft delete — flips `isDeleted` rather than removing the row. */
  async softDelete(id: string): Promise<void> {
    await prisma.knowledgeBase.update({
      where: { id },
      data: { isDeleted: true },
    });
  }
}
