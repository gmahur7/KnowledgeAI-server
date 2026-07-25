import type { RequestHandler } from "express";

import type { JwtTokenService } from "../token/jwt-token.service.js";
import { UnauthorizedError } from "../errors/http-errors.js";

const BEARER_PATTERN = /^Bearer (.+)$/i;

/**
 * Verifies the Bearer access token and binds the caller to `req.auth`, without
 * resolving any organization. Use on routes where the org is the resource in
 * the path (e.g. organization CRUD) rather than a tenant scope supplied via the
 * X-Organization-Id header — for those, use `orgContextMiddleware` instead.
 */
export function authenticateMiddleware(
  tokenService: JwtTokenService,
): RequestHandler {
  return (req, _res, next): void => {
    void (async (): Promise<void> => {
      const authHeader = req.header("authorization");
      const bearer = authHeader ? BEARER_PATTERN.exec(authHeader) : null;
      if (!bearer?.[1]) {
        throw new UnauthorizedError("Missing or malformed Authorization header");
      }

      try {
        const { userId, email } = await tokenService.verifyAccessToken(bearer[1]);
        req.auth = { userId, email };
      } catch {
        throw new UnauthorizedError("Invalid or expired access token");
      }
    })().then(next, next);
  };
}
