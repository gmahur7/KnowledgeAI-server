import type { Project as PrismaProject } from "../../generated/prisma/client.js";

export type Project = PrismaProject;

export interface CreateProjectInput {
  name: string;
  organizationId: string;
}

export interface UpdateProjectInput {
  name: string;
}

export interface ListProjectsInput {
  organizationId: string;
  page: number;
  pageSize: number;
}
