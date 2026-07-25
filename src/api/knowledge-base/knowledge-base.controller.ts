import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import {
  buildPagination,
  sendPaginated,
  sendSuccess,
} from "../../shared/http/api-response.js";
import type { KnowledgeBaseService } from "./knowledge-base.service.js";
import type {
  CreateKnowledgeBaseBody,
  KbProjectIdParams,
  KnowledgeBaseIdParams,
  ListKnowledgeBasesQuery,
  UpdateKnowledgeBaseBody,
} from "./knowledge-base.validations.js";

export class KnowledgeBaseController {
  constructor(private readonly knowledgeBaseService: KnowledgeBaseService) {}

  create = async (req: Request, res: Response): Promise<Response> => {
    const { projectId } = req.params as KbProjectIdParams;
    const { name } = req.body as CreateKnowledgeBaseBody;

    const knowledgeBase = await this.knowledgeBaseService.create(
      req.orgContext!.organizationId,
      projectId,
      name,
    );

    return sendSuccess(res, knowledgeBase, StatusCodes.CREATED);
  };

  list = async (req: Request, res: Response): Promise<Response> => {
    const { projectId } = req.params as KbProjectIdParams;
    const { page, pageSize } = req.query as unknown as ListKnowledgeBasesQuery;

    const { items, totalItems } = await this.knowledgeBaseService.list(
      req.orgContext!.organizationId,
      { projectId, page, pageSize },
    );

    return sendPaginated(
      res,
      items,
      buildPagination({ page, pageSize, totalItems }),
      StatusCodes.OK,
    );
  };

  getById = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as KnowledgeBaseIdParams;

    const knowledgeBase = await this.knowledgeBaseService.getById(
      req.orgContext!.organizationId,
      id,
    );

    return sendSuccess(res, knowledgeBase, StatusCodes.OK);
  };

  update = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as KnowledgeBaseIdParams;
    const { name } = req.body as UpdateKnowledgeBaseBody;

    const knowledgeBase = await this.knowledgeBaseService.update(
      req.orgContext!.organizationId,
      id,
      name,
    );

    return sendSuccess(res, knowledgeBase, StatusCodes.OK);
  };

  delete = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as KnowledgeBaseIdParams;

    await this.knowledgeBaseService.delete(req.orgContext!.organizationId, id);

    return sendSuccess(
      res,
      { message: "Knowledge base deleted" },
      StatusCodes.OK,
    );
  };
}
