import { Router } from "express";
import type { RequestHandler } from "express";

import { validate } from "../../shared/middleware/validate.middleware.js";
import type { RagController } from "./raq.controller.js";
import { ragQuerySchema } from "./rag.validations.js";

export function createRagRouter(
  ragController: RagController,
  orgContext: RequestHandler,
): Router {
  const router = Router();

  // Tenant-scoped: `orgContext` resolves the organization from the
  // X-Organization-Id header before retrieval runs. Answers stream back as SSE.
  router.post(
    "/rag/query",
    orgContext,
    validate(ragQuerySchema),
    ragController.query,
  );

  return router;
}
