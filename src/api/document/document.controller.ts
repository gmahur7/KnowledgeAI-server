import type { Request,Response,NextFunction } from "express";
import type { DocumentIngestionService } from "./document-ingestion.service.js";
import { BadRequestError } from "../../shared/errors/http-errors.js";
import { StatusCodes } from "http-status-codes";

export class DocumentController {
  constructor(private readonly ingestionService: DocumentIngestionService) {}

  upload = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.file) {
        throw new BadRequestError("A file is required");
      }

      const document = await this.ingestionService.ingest(
        req.orgContext!.organizationId,
        req.params.knowledgeBaseId as string,
        { buffer: req.file.buffer, originalName: req.file.originalname, mimeType: req.file.mimetype },
      );

      res.status(StatusCodes.ACCEPTED).json({ 
        success: true, 
        data: document 
    });
    } catch (error) {
      next(error);
    }
  };

  getStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const document = await this.ingestionService.getStatus(
        req.orgContext!.organizationId,
        req.params.documentId as string,
      );
      res.status(StatusCodes.OK).json({ success: true, data: document });
    } catch (error) {
      next(error);
    }
  };
}