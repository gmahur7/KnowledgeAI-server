import { Router } from "express";
import type { RequestHandler } from "express";

import { uploadFile } from "../../shared/middleware/file-upload.middleware.js";
import { validate } from "../../shared/middleware/validate.middleware.js";
import type { DocumentController } from "./document.controller.js";
import {
  documentIdParamsSchema,
  uploadDocumentParamsSchema,
} from "./document.validations.js";

export function createDocumentRouter(
  documentController: DocumentController,
  orgContext: RequestHandler
): Router {
  const router = Router();

  router.post(
    "/knowledge-bases/:knowledgeBaseId/documents",
    orgContext,
    validate(uploadDocumentParamsSchema, "params"),
    uploadFile.single("file"),
    documentController.upload
  );

  router.get(
    "/documents/:documentId/status",
    orgContext,
    validate(documentIdParamsSchema, "params"),
    documentController.getStatus
  );

  return router;
}
