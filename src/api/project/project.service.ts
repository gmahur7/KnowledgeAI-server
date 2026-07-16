import { NotFoundError } from "../../shared/errors/index.js";
import type { ProjectRepository } from "./project.repository.js";
import type {
  CreateProjectInput,
  ListProjectsInput,
  Project,
  UpdateProjectInput,
} from "./project.types.js";

export class ProjectService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async create(input: CreateProjectInput): Promise<Project> {
    return await this.projectRepository.create(input);
  }

  async getById(id: string): Promise<Project> {
    const project = await this.projectRepository.getById(id);

    if (!project) {
      throw new NotFoundError("Project not found");
    }

    return project;
  }

  async list(
    input: ListProjectsInput
  ): Promise<{ items: Project[]; totalItems: number }> {
    return await this.projectRepository.listByOrganization(input);
  }

  async update(id: string, input: UpdateProjectInput): Promise<Project> {
    
    await this.getById(id);

    return await this.projectRepository.update(id, input);
  }

  async delete(id: string): Promise<void> {
    await this.getById(id);

    await this.projectRepository.softDelete(id);
  }
}
