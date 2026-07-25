import { Router } from "express";
import type { Request } from "express";

import { SlidingWindowRateLimiterMiddleware } from "../../shared/middleware/sliding-window-rate-limiter.middleware.js";
import type { SlidingWindowRateLimiter } from "../../shared/rate-limiter/sliding-window.rate-limiter.js";
import type { RefreshTokenController } from "./refreshToken.controller.js";

// Token refresh is guarded per IP to blunt refresh-token abuse / stuffing.
const REFRESH_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const REFRESH_MAX_PER_IP = 30;

function refreshIpKey(req: Request): string {
  return `rl:refresh:ip:${req.ip ?? "unknown"}`;
}

export function createRefreshTokenRouter(
  refreshTokenController: RefreshTokenController,
  rateLimiter: SlidingWindowRateLimiter
): Router {
  const router = Router();

  const limitRefreshByIp = SlidingWindowRateLimiterMiddleware(rateLimiter, {
    maxRequests: REFRESH_MAX_PER_IP,
    windowMs: REFRESH_WINDOW_MS,
    keyGenerator: refreshIpKey,
  });

  router.post("/refresh", limitRefreshByIp, refreshTokenController.refresh);

  return router;
}
