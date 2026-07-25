import { prisma } from "../../infra/database/prisma.js";
import type { OrganizationRole } from "../../generated/prisma/enums.js";

export class MembershipRepository {
  async findRole(
    userId: string,
    organizationId: string,
  ): Promise<OrganizationRole | null> {
    const membership = await prisma.organizationMember.findFirst({
      where: { userId, organizationId },
      select: { role: true },
    });

    return membership?.role ?? null;
  }
}
