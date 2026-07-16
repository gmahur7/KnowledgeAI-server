import type { CookieOptions, Request, Response } from "express";

import { env } from "../../config/env.js";

/** Name of the httpOnly cookie carrying the refresh token. */
export const REFRESH_TOKEN_COOKIE = "refreshToken";

/** Refresh cookie lifetime — kept in step with `JWT_REFRESH_TTL` (7 days). */
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Cookie attributes shared by set and clear. A browser only removes a cookie
 * when the clearing `Set-Cookie` repeats the same name/path/domain, so every
 * operation must go through this single source of truth.
 *
 * `path` is scoped to the auth routes so the token is only ever sent back on
 * refresh/logout requests — mount any endpoint that reads it under
 * `/api/v1/auth` or the cookie will not be attached.
 */
function refreshCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/v1/auth",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

export function setRefreshTokenCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...refreshCookieOptions(),
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
  });
}

export function clearRefreshTokenCookie(res: Response): void {
  res.clearCookie(REFRESH_TOKEN_COOKIE, refreshCookieOptions());
}

export function readRefreshTokenCookie(req: Request): string | undefined {
  const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
  return cookies[REFRESH_TOKEN_COOKIE];
}
