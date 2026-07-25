import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

import {
  buildPagination,
  sendPaginated,
  sendSuccess,
} from "../../shared/http/api-response.js";
import type { OrganizationService } from "./organization.service.js";
import type {
  CreateOrganizationBody,
  ListOrganizationsQuery,
  OrganizationIdParams,
  UpdateOrganizationBody,
} from "./organization.validations.js";

export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  create = async (req: Request, res: Response): Promise<Response> => {
    const { name, contactEmail, slug } = req.body as CreateOrganizationBody;

    const organization = await this.organizationService.create({
      name,
      contactEmail,
      slug,
      ownerUserId: req.auth!.userId,
    });

    return sendSuccess(res, organization, StatusCodes.CREATED);
  };

  list = async (req: Request, res: Response): Promise<Response> => {
    const { page, pageSize } = req.query as unknown as ListOrganizationsQuery;

    const { items, totalItems } = await this.organizationService.list({
      userId: req.auth!.userId,
      page,
      pageSize,
    });

    return sendPaginated(
      res,
      items,
      buildPagination({ page, pageSize, totalItems }),
      StatusCodes.OK,
    );
  };

  getById = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as OrganizationIdParams;

    const organization = await this.organizationService.getById(
      req.auth!.userId,
      id,
    );

    return sendSuccess(res, organization, StatusCodes.OK);
  };

  update = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as OrganizationIdParams;
    const body = req.body as UpdateOrganizationBody;

    const organization = await this.organizationService.update(
      req.auth!.userId,
      id,
      body,
    );

    return sendSuccess(res, organization, StatusCodes.OK);
  };

  delete = async (req: Request, res: Response): Promise<Response> => {
    const { id } = req.params as OrganizationIdParams;

    await this.organizationService.delete(req.auth!.userId, id);

    return sendSuccess(res, { message: "Organization deleted" }, StatusCodes.OK);
  };
}
