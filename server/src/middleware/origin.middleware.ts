import type { RequestHandler } from "express";

import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const verifyOrigin: RequestHandler = (
  req,
  _res,
  next
) => {
  const origin = req.get("Origin");

  if (!origin) {
    if (env.NODE_ENV === "production") {
      return next(
        new ApiError(403, "Request origin required")
      );
    }

    return next();
  }

  if (origin !== new URL(env.CLIENT_URL).origin) {
    return next(
      new ApiError(403, "Request origin not allowed")
    );
  }

  next();
};