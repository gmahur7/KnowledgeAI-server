import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import {
  buildPagination,
  sendPaginated,
  sendSuccess,
} from "../../shared/http/api-response.js";
import type { ProjectService } from "./project.service.js";
import type {
  CreateProjectBody,
  ListProjectsQuery,
  ProjectIdParams,
  UpdateProjectBody,
} from "./project.validations.js";

export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  create = async (req: Request, res: Response): Promise<Response> => {
    const { name, organizationId } = req.body as CreateProjectBody;

    const project = await this.projectService.create({ name, organizationId });

    return sendSuccess(res, project, StatusCodes.CREATED);
  };

  getById = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as ProjectIdParams;

    const project = await this.projectService.getById(id);

    return sendSuccess(res, project, StatusCodes.OK);
  };

  list = async (req: Request, res: Response): Promise<Response> => {
    const { organizationId, page, pageSize } =
      req.query as unknown as ListProjectsQuery;

    const { items, totalItems } = await this.projectService.list({
      organizationId,
      page,
      pageSize,
    });

    return sendPaginated(
      res,
      items,
      buildPagination({ page, pageSize, totalItems }),
      StatusCodes.OK
    );
  };

  update = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as ProjectIdParams;
    const { name } = req.body as UpdateProjectBody;

    const project = await this.projectService.update(id, { name });

    return sendSuccess(res, project, StatusCodes.OK);
  };

  delete = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as ProjectIdParams;

    await this.projectService.delete(id);

    return sendSuccess(res, { message: "Project deleted" }, StatusCodes.OK);
  };
}
