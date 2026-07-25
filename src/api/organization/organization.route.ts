import { Router } from "express";
import type { RequestHandler } from "express";

import { validate } from "../../shared/middleware/validate.middleware.js";
import type { OrganizationController } from "./organization.controller.js";
import {
  createOrganizationSchema,
  listOrganizationsQuerySchema,
  organizationIdParamsSchema,
  updateOrganizationSchema,
} from "./organization.validations.js";

export function createOrganizationRouter(
  organizationController: OrganizationController,
  authenticate: RequestHandler,
): Router {
  const router = Router();

  router.use(authenticate);

  router.post(
    "/",
    validate(createOrganizationSchema),
    organizationController.create,
  );

  router.get(
    "/",
    validate(listOrganizationsQuerySchema, "query"),
    organizationController.list,
  );

  router.get(
    "/:id",
    validate(organizationIdParamsSchema, "params"),
    organizationController.getById,
  );

  router.patch(
    "/:id",
    validate(organizationIdParamsSchema, "params"),
    validate(updateOrganizationSchema),
    organizationController.update,
  );

  router.delete(
    "/:id",
    validate(organizationIdParamsSchema, "params"),
    organizationController.delete,
  );

  return router;
}
