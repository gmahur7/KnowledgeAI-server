import { Router } from "express";
import type { Request } from "express";

import { validate } from "../../shared/middleware/validate.middleware.js";
import { SlidingWindowRateLimiterMiddleware } from "../../shared/middleware/sliding-window-rate-limiter.middleware.js";
import type { SlidingWindowRateLimiter } from "../../shared/rate-limiter/sliding-window.rate-limiter.js";
import type { AuthController } from "./auth.controller.js";
import { loginSchema, registerSchema } from "./auth.validations.js";

const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOGIN_MAX_PER_EMAIL = 5;
const LOGIN_MAX_PER_IP = 20;

// Registration is guarded per IP to blunt automated sign-up abuse.
const REGISTER_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const REGISTER_MAX_PER_IP = 10;

function loginEmailKey(req: Request): string {
  // Runs after `validate`, so the email is already trimmed + lowercased.
  const email = (req.body as { email?: string }).email ?? "unknown";
  return `rl:login:email:${email}`;
}

function loginIpKey(req: Request): string {
  return `rl:login:ip:${req.ip ?? "unknown"}`;
}

function registerIpKey(req: Request): string {
  return `rl:register:ip:${req.ip ?? "unknown"}`;
}

export function createAuthRouter(
  authController: AuthController,
  rateLimiter: SlidingWindowRateLimiter
): Router {
  const router = Router();

  const limitLoginByIp = SlidingWindowRateLimiterMiddleware(rateLimiter, {
    maxRequests: LOGIN_MAX_PER_IP,
    windowMs: LOGIN_WINDOW_MS,
    keyGenerator: loginIpKey,
  });

  const limitLoginByEmail = SlidingWindowRateLimiterMiddleware(rateLimiter, {
    maxRequests: LOGIN_MAX_PER_EMAIL,
    windowMs: LOGIN_WINDOW_MS,
    keyGenerator: loginEmailKey,
  });

  const limitRegisterByIp = SlidingWindowRateLimiterMiddleware(rateLimiter, {
    maxRequests: REGISTER_MAX_PER_IP,
    windowMs: REGISTER_WINDOW_MS,
    keyGenerator: registerIpKey,
  });

  router.post(
    "/register",
    limitRegisterByIp,
    validate(registerSchema),
    authController.register
  );
  
  router.post(
    "/login",
    validate(loginSchema),
    limitLoginByIp,
    limitLoginByEmail,
    authController.login
  );
  router.post("/logout", authController.logout);

  return router;
}
