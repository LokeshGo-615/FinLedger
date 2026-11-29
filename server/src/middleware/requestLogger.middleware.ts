import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";

import { logger } from "../utils/logger.js";

export const requestLogger = pinoHttp({
  logger,

  genReqId: (_req, res) => {
    const requestId = randomUUID();

    res.setHeader("X-Request-ID", requestId);

    return requestId;
  },

  serializers: {
    req(req) {
      return {
        id: req.id,
        method: req.method,
      };
    },

    res(res) {
      return {
        statusCode: res.statusCode,
      };
    },
  },

  customLogLevel: (_req, res, error) => {
    if (error || res.statusCode >= 500) {
      return "error";
    }

    if (res.statusCode >= 400) {
      return "warn";
    }

    return "info";
  },

  customSuccessMessage: () =>
    "Request completed",

  customErrorMessage: () =>
    "Request failed",
});