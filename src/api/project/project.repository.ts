import { prisma } from "../../infra/database/prisma.js";
import type {
  CreateProjectInput,
  ListProjectsInput,
  Project,
  UpdateProjectInput,
} from "./project.types.js";

export class ProjectRepository {
  async create(data: CreateProjectInput): Promise<Project> {
    return await prisma.project.create({ data });
  }

  async getById(id: string): Promise<Project | null> {
    return await prisma.project.findFirst({
      where: { id, isDeleted: false },
    });
  }

  /** A project scoped to an organization — used to enforce tenant ownership. */
  async getByIdInOrganization(
    id: string,
    organizationId: string
  ): Promise<Project | null> {
    return await prisma.project.findFirst({
      where: { id, organizationId, isDeleted: false },
    });
  }

  async listByOrganization({
    organizationId,
    page,
    pageSize,
  }: ListProjectsInput): Promise<{ items: Project[]; totalItems: number }> {
    const where = { organizationId, isDeleted: false };

    const [items, totalItems] = await Promise.all([
      prisma.project.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.project.count({ where }),
    ]);

    return { items, totalItems };
  }

  async update(id: string, data: UpdateProjectInput): Promise<Project> {
    return await prisma.project.update({
      where: { id },
      data,
    });
  }

  /** Soft delete — flips `isDeleted` rather than removing the row. */
  async softDelete(id: string): Promise<void> {
    await prisma.project.update({
      where: { id },
      data: { isDeleted: true },
    });
  }
}

const projectRepository = new ProjectRepository();
export default projectRepository;
