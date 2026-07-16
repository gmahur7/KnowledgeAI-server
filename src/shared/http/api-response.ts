import type { Response } from "express";
import { StatusCodes } from "http-status-codes";

/**
 * Standard error shape carried inside every failed response envelope.
 */
export interface ApiError {
  message: string;
  code: string;
  details?: unknown;
}

/**
 * Pagination metadata for list endpoints.
 */
export interface Pagination {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * The single envelope every HTTP response uses.
 *
 * Exactly one of `data` / `error` is populated: `data` on success,
 * `error` on failure. `pagination` is present only for paginated lists.
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
  pagination: Pagination | null;
}

/** Build pagination metadata from raw page inputs. */
export function buildPagination(params: {
  page: number;
  pageSize: number;
  totalItems: number;
}): Pagination {
  const { page, pageSize, totalItems } = params;
  const totalPages = pageSize > 0 ? Math.ceil(totalItems / pageSize) : 0;

  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

/** Send a successful response with a data payload. */
export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode: number = StatusCodes.OK
): Response {
  const body: ApiResponse<T> = {
    success: true,
    data,
    error: null,
    pagination: null,
  };

  return res.status(statusCode).json(body);
}

/** Send a successful paginated list response. */
export function sendPaginated<T>(
  res: Response,
  data: T,
  pagination: Pagination,
  statusCode: number = StatusCodes.OK
): Response {
  const body: ApiResponse<T> = {
    success: true,
    data,
    error: null,
    pagination,
  };

  return res.status(statusCode).json(body);
}

/** Send a failure response. Prefer throwing AppError and letting the
 *  global error handler format this; use directly only when needed. */
export function sendError(
  res: Response,
  statusCode: number,
  error: ApiError
): Response {
  const body: ApiResponse<null> = {
    success: false,
    data: null,
    error,
    pagination: null,
  };

  return res.status(statusCode).json(body);
}
