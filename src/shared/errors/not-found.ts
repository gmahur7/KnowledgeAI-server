import { StatusCodes } from "http-status-codes";

import { AppError } from "./app-error.js";

export class NotFoundError extends AppError {
  constructor(message = "Resource not found", details?: unknown) {
    super(message, StatusCodes.NOT_FOUND, { details });
  }
}
