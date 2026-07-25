import { NotFoundError } from "../../shared/errors/index.js";
import type { ProjectRepository } from "../project/project.repository.js";
import type { KnowledgeBaseRepository } from "./knowledge-base.repository.js";
import type {
  KnowledgeBase,
  ListKnowledgeBasesInput,
} from "./knowledge-base.types.js";

export class KnowledgeBaseService {
  constructor(
    private readonly knowledgeBaseRepository: KnowledgeBaseRepository,
    private readonly projectRepository: ProjectRepository,
  ) {}

  async create(
    organizationId: string,
    projectId: string,
    name: string,
  ): Promise<KnowledgeBase> {
    await this.requireProject(organizationId, projectId);
    return await this.knowledgeBaseRepository.create({ projectId, name });
  }

  async list(
    organizationId: string,
    input: ListKnowledgeBasesInput,
  ): Promise<{ items: KnowledgeBase[]; totalItems: number }> {
    await this.requireProject(organizationId, input.projectId);
    return await this.knowledgeBaseRepository.listByProject(input);
  }

  async getById(
    organizationId: string,
    id: string,
  ): Promise<KnowledgeBase> {
    return await this.requireKnowledgeBase(organizationId, id);
  }

  async update(
    organizationId: string,
    id: string,
    name: string,
  ): Promise<KnowledgeBase> {
    await this.requireKnowledgeBase(organizationId, id);
    return await this.knowledgeBaseRepository.update(id, { name });
  }

  async delete(organizationId: string, id: string): Promise<void> {
    await this.requireKnowledgeBase(organizationId, id);
    await this.knowledgeBaseRepository.softDelete(id);
  }

  /** Asserts the project exists in the caller's organization. */
  private async requireProject(
    organizationId: string,
    projectId: string,
  ): Promise<void> {
    const project = await this.projectRepository.getByIdInOrganization(
      projectId,
      organizationId,
    );
    if (!project) {
      throw new NotFoundError("Project not found");
    }
  }

  /** Loads a knowledge base scoped to the caller's organization, or 404s. */
  private async requireKnowledgeBase(
    organizationId: string,
    id: string,
  ): Promise<KnowledgeBase> {
    const knowledgeBase =
      await this.knowledgeBaseRepository.findByIdInOrganization(
        id,
        organizationId,
      );
    if (!knowledgeBase) {
      throw new NotFoundError("Knowledge base not found");
    }
    return knowledgeBase;
  }
}
