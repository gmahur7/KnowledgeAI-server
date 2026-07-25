import { z } from "zod";

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must be lowercase alphanumeric words separated by single hyphens",
  );

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(1, "Organization name is required").max(120),
  contactEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("A valid contact email is required"),
  // Optional: the service derives one from `name` when omitted.
  slug: slugSchema.optional(),
});

export type CreateOrganizationBody = z.infer<typeof createOrganizationSchema>;

export const updateOrganizationSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    contactEmail: z.string().trim().toLowerCase().email().optional(),
    slug: slugSchema.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "Provide at least one field to update",
  });

export type UpdateOrganizationBody = z.infer<typeof updateOrganizationSchema>;

export const organizationIdParamsSchema = z.object({
  id: z.string().uuid("A valid organization id is required"),
});

export type OrganizationIdParams = z.infer<typeof organizationIdParamsSchema>;

export const listOrganizationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListOrganizationsQuery = z.infer<typeof listOrganizationsQuerySchema>;
