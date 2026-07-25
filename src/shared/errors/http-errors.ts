import { StatusCodes } from 'http-status-codes';

import { AppError } from './app-error.js';

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', details?: unknown) {
    super(message, StatusCodes.BAD_REQUEST, { details });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized', details?: unknown) {
    super(message, StatusCodes.UNAUTHORIZED, { details });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden', details?: unknown) {
    super(message, StatusCodes.FORBIDDEN, { details });
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict', details?: unknown) {
    super(message, StatusCodes.CONFLICT, { details });
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details?: unknown) {
    super(message, StatusCodes.UNPROCESSABLE_ENTITY, { details });
  }
}

export class TooManyRequestsError extends AppError {
  readonly errorCode = "TOO_MANY_REQUESTS";
  constructor(message = 'Too many requests', details?: unknown) {
    super(message, StatusCodes.TOO_MANY_REQUESTS, { details });
  }
}

export class UnsupportedFileTypeError extends AppError {
  constructor(mimeType?: string, details?: unknown) {
    super(
      mimeType ? `Unsupported file type: ${mimeType}` : 'Unsupported file type',
      StatusCodes.UNSUPPORTED_MEDIA_TYPE,
      { details }
    );
  }
}

export class InternalServerError extends AppError {
  constructor(message = 'Internal server error', cause?: unknown) {
    super(message, StatusCodes.INTERNAL_SERVER_ERROR, {
      isOperational: false,
      cause,
    });
  }
}
