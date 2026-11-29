import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  req,
  res,
  next
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const requestId = res.getHeader("X-Request-ID");

  const respond = (
    statusCode: number,
    message: string,
    errors?: unknown[]
  ) => {
    res.status(statusCode).json({
      success: false,
      statusCode,
      message,
      requestId,
      ...(errors ? { errors } : {}),
    });
  };

  if (error instanceof ZodError) {
    respond(
      400,
      "Validation failed",
      error.issues.map(issue => ({
        path: issue.path.join("."),
        message: issue.message,
      }))
    );

    return;
  }

  if (error instanceof ApiError) {
    if (error.statusCode >= 500) {
      logger.error(
        {
          requestId,
          method: req.method,
          statusCode: error.statusCode,
        },
        "Application error"
      );
    }

    respond(error.statusCode, error.message);
    return;
  }

  if (typeof error === "object" && error !== null) {
    const details = error as {
      code?: number;
      type?: string;
    };

    if (details.code === 11000) {
      respond(409, "Resource already exists");
      return;
    }

    if (details.type === "entity.parse.failed") {
      respond(400, "Invalid JSON request body");
      return;
    }

    if (details.type === "entity.too.large") {
      respond(413, "Request body too large");
      return;
    }
  }

  logger.error(
    {
      requestId,
      method: req.method,
      errorType:
        error instanceof Error
          ? error.name
          : "UnknownError",
    },
    "Unhandled server error"
  );

  respond(500, "Internal server error");
};