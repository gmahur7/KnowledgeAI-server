import { OrganizationRole } from "../../generated/prisma/enums.js";
import { ForbiddenError, NotFoundError } from "../../shared/errors/index.js";
import type { MembershipRepository } from "./membership.repository.js";
import type { OrganizationRepository } from "./organization.repository.js";
import type {
  ListOrganizationsInput,
  Organization,
  UpdateOrganizationInput,
} from "./organization.types.js";

/** Roles allowed to mutate an organization's own record. */
const CAN_UPDATE: readonly OrganizationRole[] = [
  OrganizationRole.OWNER,
  OrganizationRole.ADMIN,
];
const CAN_DELETE: readonly OrganizationRole[] = [OrganizationRole.OWNER];

export interface CreateOrganizationCommand {
  name: string;
  contactEmail: string;
  slug?: string;
  ownerUserId: string;
}

export class OrganizationService {
  constructor(
    private readonly organizationRepository: OrganizationRepository,
    private readonly membershipRepository: MembershipRepository,
  ) {}

  async create(command: CreateOrganizationCommand): Promise<Organization> {
    return await this.organizationRepository.create({
      name: command.name,
      contactEmail: command.contactEmail,
      slug: command.slug ?? this.slugify(command.name),
      ownerUserId: command.ownerUserId,
    });
  }

  async list(
    input: ListOrganizationsInput,
  ): Promise<{ items: Organization[]; totalItems: number }> {
    return await this.organizationRepository.listForUser(input);
  }

  async getById(userId: string, id: string): Promise<Organization> {
    // Membership is checked first so a non-member can't distinguish "exists"
    // from "not found" — both paths look the same to them.
    await this.requireRole(userId, id);
    return await this.getExisting(id);
  }

  async update(
    userId: string,
    id: string,
    input: UpdateOrganizationInput,
  ): Promise<Organization> {
    await this.requireRole(userId, id, CAN_UPDATE);
    await this.getExisting(id);
    return await this.organizationRepository.update(id, input);
  }

  async delete(userId: string, id: string): Promise<void> {
    await this.requireRole(userId, id, CAN_DELETE);
    await this.getExisting(id);
    await this.organizationRepository.softDelete(id);
  }

  private async getExisting(id: string): Promise<Organization> {
    const organization = await this.organizationRepository.findById(id);
    if (!organization) {
      throw new NotFoundError("Organization not found");
    }
    return organization;
  }

  /**
   * Asserts the caller holds one of `allowed` roles in the organization.
   * Defaults to any membership, so this doubles as an access check for reads.
   */
  private async requireRole(
    userId: string,
    organizationId: string,
    allowed?: readonly OrganizationRole[],
  ): Promise<OrganizationRole> {
    const role = await this.membershipRepository.findRole(userId, organizationId);
    if (!role || (allowed && !allowed.includes(role))) {
      throw new ForbiddenError(
        "You do not have permission to access this organization",
      );
    }
    return role;
  }

  private slugify(name: string): string {
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 120);
    return slug.length > 0 ? slug : "organization";
  }
}
