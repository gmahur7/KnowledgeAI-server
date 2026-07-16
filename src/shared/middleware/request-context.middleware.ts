import { randomUUID } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

import { logger } from "../../infra/logging/logger.js";
import { runWithLogContext } from "../../infra/logging/logger-context.js";

const CORRELATION_ID_HEADER = "x-request-id";

/**
 * Assigns a correlation id to every request (honoring an inbound
 * `x-request-id` if present), binds it to the async-local log context so all
 * downstream logs are stamped with it, and logs one structured line per
 * completed request.
 */
export function requestContext(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const inbound = req.header(CORRELATION_ID_HEADER);
  const correlationId = inbound && inbound.length > 0 ? inbound : randomUUID();

  res.setHeader(CORRELATION_ID_HEADER, correlationId);

  runWithLogContext({ correlationId }, () => {
    const startedAt = process.hrtime.bigint();

    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;

      // Bind correlationId explicitly: the "finish" event fires outside the
      // async-local context, so the logger mixin can't recover it here.
      logger.info(
        {
          correlationId,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
        },
        "request completed"
      );
    });

    next();
  });
}
