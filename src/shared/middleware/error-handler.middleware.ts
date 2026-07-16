import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ZodError } from "zod";

import { AppError } from "../errors/app-error.js";
import { logger } from "../../infra/logging/logger.js";
import { sendError, type ApiError } from "../http/api-response.js";

/**
 * Global Express error handler. Must be registered LAST, after all routes.
 *
 * Contract:
 *  - Operational errors (AppError, ZodError) return their status + a safe,
 *    client-facing message.
 *  - Everything else is treated as an unexpected bug: logged in full and
 *    returned as a generic 500 so we never leak internals to the client.
 *
 * Always responds with the shared { success, data, error, pagination } envelope.
 */
export const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // If a response has already started streaming, we can't rewrite the
  // status/body — hand off to Express's default handler to close the socket.
  if (res.headersSent) {
    next(error);
    return;
  }

  const { statusCode, apiError, isOperational } = normalizeError(error);

  const log = logger.child({
    method: req.method,
    path: req.originalUrl,
    statusCode,
    errorCode: apiError.code,
  });

  if (isOperational) {
    log.warn({ err: error }, apiError.message);
  } else {
    // Unexpected: keep the full error (stack, cause) for debugging.
    log.error({ err: error }, "Unhandled error");
  }

  sendError(res, statusCode, apiError);
};

function normalizeError(error: unknown): {
  statusCode: number;
  apiError: ApiError;
  isOperational: boolean;
} {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      isOperational: error.isOperational,
      apiError: {
        message: error.isOperational ? error.message : "Internal Server Error",
        code: error.name,
        details: error.details ?? undefined,
      },
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
      isOperational: true,
      apiError: {
        message: "Validation failed",
        code: "VALIDATION_ERROR",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    };
  }

  return {
    statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
    isOperational: false,
    apiError: {
      message: "Internal Server Error",
      code: "INTERNAL_SERVER_ERROR",
    },
  };
}
