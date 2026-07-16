import { env } from "./config/env.js";
import { AuthController } from "./api/auth/auth.controller.js";
import { AuthService } from "./api/auth/auth.service.js";
import { ProjectController } from "./api/project/project.controller.js";
import { ProjectRepository } from "./api/project/project.repository.js";
import { ProjectService } from "./api/project/project.service.js";
import { RefreshTokenController } from "./api/refresh-token/refreshToken.controller.js";
import { RefreshTokenRepository } from "./api/refresh-token/refreshToken.repository.js";
import { RefreshTokenService } from "./api/refresh-token/refreshToken.service.js";
import { UserRepository } from "./api/user/user.repository.js";
import { PasswordHash } from "./shared/hasing/password-hasing.js";
import { JwtTokenService } from "./shared/token/jwt-token.service.js";
import { TokenRevocationService } from "./shared/token/token-revocation.service.js";
import { SlidingWindowRateLimiter } from "./shared/rate-limiter/sliding-window.rate-limiter.js";
import { redis } from "./infra/cache/redis.js";

/**
 * The wired object graph exposed to the HTTP layer. Routers depend on the
 * controllers here; they never construct their own dependencies.
 */
export interface Container {
  authController: AuthController;
  refreshTokenController: RefreshTokenController;
  projectController: ProjectController;
  loginRateLimiter: SlidingWindowRateLimiter;
}

/**
 * Composition root: the single place the application's dependency graph is
 * assembled. Constructing everything here (rather than in feature modules)
 * keeps wiring explicit, makes swapping implementations trivial, and lets
 * tests build a container with fakes.
 */
export function createContainer(): Container {
  // Shared singletons.
  const userRepository = new UserRepository();
  const passwordHash = new PasswordHash();
  const tokenService = new JwtTokenService(
    env.JWT_ACCESS_SECRET,
    env.JWT_REFRESH_SECRET,
    env.JWT_ACCESS_TTL,
    env.JWT_REFRESH_TTL
  );
  const tokenRevocationService = new TokenRevocationService(redis);
  const loginRateLimiter = new SlidingWindowRateLimiter(redis);

  // Refresh-token persistence (revocation + rotation).
  const refreshTokenRepository = new RefreshTokenRepository();
  const refreshTokenService = new RefreshTokenService(
    refreshTokenRepository,
    tokenService
  );

  // Auth feature.
  const authService = new AuthService(userRepository, passwordHash);
  const authController = new AuthController(
    authService,
    tokenService,
    tokenRevocationService,
    refreshTokenService
  );
  const refreshTokenController = new RefreshTokenController(
    refreshTokenService,
    tokenService,
    userRepository
  );

  // Project feature.
  const projectRepository = new ProjectRepository();
  const projectService = new ProjectService(projectRepository);
  const projectController = new ProjectController(projectService);

  return {
    authController,
    refreshTokenController,
    projectController,
    loginRateLimiter,
  };
}
