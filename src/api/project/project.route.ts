import { Router } from "express";

import { validate } from "../../shared/middleware/validate.middleware.js";
import type { ProjectController } from "./project.controller.js";
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamsSchema,
  updateProjectSchema,
} from "./project.validations.js";

export function createProjectRouter(
  projectController: ProjectController
): Router {
  const router = Router();

  router.post(
    "/",
    validate(createProjectSchema),
    projectController.create
  );

  router.get(
    "/",
    validate(listProjectsQuerySchema, "query"),
    projectController.list
  );

  router.get(
    "/:id",
    validate(projectIdParamsSchema, "params"),
    projectController.getById
  );

  router.patch(
    "/:id",
    validate(projectIdParamsSchema, "params"),
    validate(updateProjectSchema),
    projectController.update
  );

  router.delete(
    "/:id",
    validate(projectIdParamsSchema, "params"),
    projectController.delete
  );

  return router;
}
