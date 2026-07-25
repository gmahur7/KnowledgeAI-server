import { Router } from "express";
import type { RequestHandler } from "express";

import { validate } from "../../shared/middleware/validate.middleware.js";
import type { KnowledgeBaseController } from "./knowledge-base.controller.js";
import {
  createKnowledgeBaseSchema,
  kbProjectIdParamsSchema,
  knowledgeBaseIdParamsSchema,
  listKnowledgeBasesQuerySchema,
  updateKnowledgeBaseSchema,
} from "./knowledge-base.validations.js";

export function createKnowledgeBaseRouter(
  knowledgeBaseController: KnowledgeBaseController,
  orgContext: RequestHandler,
): Router {
  const router = Router();

  // Knowledge bases are tenant-scoped through their project, so every route
  // runs `orgContext` (X-Organization-Id header + membership) first. It's
  // applied per-route rather than router-wide so unmatched paths under the
  // shared /api/v1 mount fall through to the 404 handler.
  router.post(
    "/projects/:projectId/knowledge-bases",
    orgContext,
    validate(kbProjectIdParamsSchema, "params"),
    validate(createKnowledgeBaseSchema),
    knowledgeBaseController.create,
  );

  router.get(
    "/projects/:projectId/knowledge-bases",
    orgContext,
    validate(kbProjectIdParamsSchema, "params"),
    validate(listKnowledgeBasesQuerySchema, "query"),
    knowledgeBaseController.list,
  );

  router.get(
    "/knowledge-bases/:id",
    orgContext,
    validate(knowledgeBaseIdParamsSchema, "params"),
    knowledgeBaseController.getById,
  );

  router.patch(
    "/knowledge-bases/:id",
    orgContext,
    validate(knowledgeBaseIdParamsSchema, "params"),
    validate(updateKnowledgeBaseSchema),
    knowledgeBaseController.update,
  );

  router.delete(
    "/knowledge-bases/:id",
    orgContext,
    validate(knowledgeBaseIdParamsSchema, "params"),
    knowledgeBaseController.delete,
  );

  return router;
}
