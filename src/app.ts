import cookieParser from "cookie-parser";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";

import { createAuthRouter } from "./api/auth/auth.route.js";
import { createProjectRouter } from "./api/project/project.route.js";
import { createRefreshTokenRouter } from "./api/refresh-token/refreshToken.route.js";
import type { Container } from "./container.js";
import { NotFoundError } from "./shared/errors/index.js";
import { sendSuccess } from "./shared/http/api-response.js";
import { errorHandler } from "./shared/middleware/error-handler.middleware.js";
import { requestContext } from "./shared/middleware/request-context.middleware.js";

const BODY_LIMIT = "1mb";

/**
 * Builds and configures the Express application.
 *
 * Kept free of network side effects (no `listen`) so it can be imported
 * directly in integration tests. `server.ts` is responsible for binding
 * the port and lifecycle. Middleware order matters and is intentional:
 * parsing → request context/logging → routes → 404 → error handler (last).
 */
export function createApp(container: Container): Express {
  const app = express();

  // Don't advertise the framework, and trust the proxy so `req.ip` and
  // `secure` reflect the real client behind a load balancer / reverse proxy.
  app.disable("x-powered-by");
  app.set("trust proxy", true);

  // Body parsers with an explicit size limit to blunt oversized-payload DoS.
  app.use(express.json({ limit: BODY_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: BODY_LIMIT }));

  // Parse cookies into `req.cookies` (e.g. the httpOnly refresh token).
  app.use(cookieParser());

  // Per-request correlation id + structured access logging.
  app.use(requestContext);

  // Liveness/readiness probe — cheap, unauthenticated, no logging noise.
  app.get("/health", (_req: Request, res: Response) => {
    sendSuccess(res, {
      status: "ok",
      uptime: process.uptime(),
    });
  });

  // Feature routers. The refresh router shares the /api/v1/auth base so the
  // path-scoped refresh cookie is attached to its requests.
  app.use(
    "/api/v1/auth",
    createAuthRouter(container.authController, container.loginRateLimiter)
  );
  app.use(
    "/api/v1/auth",
    createRefreshTokenRouter(container.refreshTokenController)
  );

  // Project resource router.
  app.use("/api/v1/projects", createProjectRouter(container.projectController));

  // Anything unmatched becomes a 404 routed through the error handler so it
  // uses the same response envelope as every other error.
  app.use((req: Request, _res: Response, next: NextFunction) => {
    next(
      new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`)
    );
  });

  // Global error handler — MUST be registered last.
  app.use(errorHandler);

  return app;
}
