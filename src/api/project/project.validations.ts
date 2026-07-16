import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(120),
  organizationId: z.string().uuid("A valid organization id is required"),
});

export type CreateProjectBody = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(120),
});

export type UpdateProjectBody = z.infer<typeof updateProjectSchema>;

export const projectIdParamsSchema = z.object({
  id: z.string().uuid("A valid project id is required"),
});

export type ProjectIdParams = z.infer<typeof projectIdParamsSchema>;

export const listProjectsQuerySchema = z.object({
  organizationId: z.string().uuid("A valid organization id is required"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;
