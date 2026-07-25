import type { Organization as PrismaOrganization } from "../../generated/prisma/client.js";

export type Organization = PrismaOrganization;

export interface CreateOrganizationInput {
  name: string;
  contactEmail: string;
  slug: string;
  /** The creating user, recorded as the organization's OWNER member. */
  ownerUserId: string;
}

export interface UpdateOrganizationInput {
  name?: string;
  contactEmail?: string;
  slug?: string;
}

export interface ListOrganizationsInput {
  userId: string;
  page: number;
  pageSize: number;
}
