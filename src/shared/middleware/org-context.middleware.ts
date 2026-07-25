import type { RequestHandler } from "express";

import type { MembershipRepository } from "../../api/organization/membership.repository.js";
import type { JwtTokenService } from "../token/jwt-token.service.js";
import {
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
} from "../errors/http-errors.js";

const ORGANIZATION_ID_HEADER = "x-organization-id";
const BEARER_PATTERN = /^Bearer (.+)$/i;

export function orgContextMiddleware(
  tokenService: JwtTokenService,
  membershipRepository: MembershipRepository,
): RequestHandler {
  return (req, _res, next): void => {
    void (async (): Promise<void> => {
      const authHeader = req.header("authorization");
      const bearer = authHeader ? BEARER_PATTERN.exec(authHeader) : null;
      if (!bearer?.[1]) {
        throw new UnauthorizedError("Missing or malformed Authorization header");
      }

      let userId: string;
      try {
        ({ userId } = await tokenService.verifyAccessToken(bearer[1]));
      } catch {
        throw new UnauthorizedError("Invalid or expired access token");
      }

      const organizationId = req.header(ORGANIZATION_ID_HEADER);
      if (!organizationId) {
        throw new BadRequestError(`Missing ${ORGANIZATION_ID_HEADER} header`);
      }

      const role = await membershipRepository.findRole(userId, organizationId);
      if (!role) {
        throw new ForbiddenError("You are not a member of this organization");
      }

      req.orgContext = { userId, organizationId, role };
    })().then(next, next);
  };
}
