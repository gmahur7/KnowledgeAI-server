import { Prisma } from "../../generated/prisma/client.js";
import { OrganizationRole } from "../../generated/prisma/enums.js";
import { prisma } from "../../infra/database/prisma.js";
import {
  ConflictError,
  InternalServerError,
} from "../../shared/errors/http-errors.js";
import type {
  CreateOrganizationInput,
  ListOrganizationsInput,
  Organization,
  UpdateOrganizationInput,
} from "./organization.types.js";

export class OrganizationRepository {
  /**
   * Creates the organization and its OWNER membership in one transaction, so a
   * failure never leaves an org that nobody can access.
   */
  async create(input: CreateOrganizationInput): Promise<Organization> {
    const { ownerUserId, ...data } = input;

    try {
      return await prisma.$transaction(async (tx) => {
        const organization = await tx.organization.create({ data });

        await tx.organizationMember.create({
          data: {
            userId: ownerUserId,
            organizationId: organization.id,
            role: OrganizationRole.OWNER,
          },
        });

        return organization;
      });
    } catch (error) {
      this.rethrowUniqueViolation(error);
    }
  }

  async findById(id: string): Promise<Organization | null> {
    return await prisma.organization.findFirst({
      where: { id, isDeleted: false },
    });
  }

  async listForUser({
    userId,
    page,
    pageSize,
  }: ListOrganizationsInput): Promise<{
    items: Organization[];
    totalItems: number;
  }> {
    const where = {
      isDeleted: false,
      members: { some: { userId } },
    };

    const [items, totalItems] = await Promise.all([
      prisma.organization.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.organization.count({ where }),
    ]);

    return { items, totalItems };
  }

  async update(
    id: string,
    data: UpdateOrganizationInput,
  ): Promise<Organization> {
    try {
      return await prisma.organization.update({ where: { id }, data });
    } catch (error) {
      this.rethrowUniqueViolation(error);
    }
  }

  /** Soft delete — flips `isDeleted` rather than removing the row. */
  async softDelete(id: string): Promise<void> {
    await prisma.organization.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  /**
   * Translates a unique-constraint violation (duplicate slug or contactEmail)
   * into a 409; anything else is rethrown unchanged.
   */
  private rethrowUniqueViolation(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const target = error.meta?.["target"];
      const fields = Array.isArray(target)
        ? target.join(", ")
        : "slug or contact email";
      throw new ConflictError(
        `An organization with this ${fields} already exists`,
      );
    }

    throw error instanceof Error
      ? error
      : new InternalServerError("Unexpected database error", error);
  }
}
