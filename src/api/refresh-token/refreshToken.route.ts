import { Router } from "express";

import type { RefreshTokenController } from "./refreshToken.controller.js";

export function createRefreshTokenRouter(
  refreshTokenController: RefreshTokenController
): Router {
  const router = Router();

  router.post("/refresh", refreshTokenController.refresh);

  return router;
}
