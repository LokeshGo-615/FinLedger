import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import path from "node:path";
import { fileURLToPath } from "node:url";

import { env } from "./config/env.js";

import authRoutes from "./modules/auth/auth.routes.js";
import accountRoutes from "./modules/account/account.routes.js";
import transactionRoutes from "./modules/transactions/transaction.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import statementRoutes from "./modules/statements/statement.routes.js";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";

import {
  liveness,
  readiness,
} from "./modules/health/health.controller.js";

import { ApiResponse } from "./utils/ApiResponse.js";
import { ApiError } from "./utils/ApiError.js";

import { errorHandler } from "./middleware/error.middleware.js";
import { requestLogger } from "./middleware/requestLogger.middleware.js";

import {
  globalRateLimiter,
} from "./middleware/distributedRateLimit.js";

const app = express();

app.disable("x-powered-by");

// Render reverse proxy.

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Request logging.

app.use(requestLogger);

// Security headers.

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],

        scriptSrc: ["'self'"],

        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
        ],

        fontSrc: [
          "'self'",
          "https://fonts.gstatic.com",
        ],

        imgSrc: [
          "'self'",
          "data:",
          "blob:",
        ],

        connectSrc: ["'self'"],

        objectSrc: ["'none'"],

        frameAncestors: ["'none'"],
      },
    },
  })
);

// CORS configuration.

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Idempotency-Key",
    ],

    exposedHeaders: [
      "X-Request-ID",
      "RateLimit",
      "RateLimit-Policy",
    ],

    maxAge: 600,
  })
);

// Prevent caching of financial API responses.

app.use("/api/v1", (_req, res, next) => {
  res.setHeader(
    "Cache-Control",
    "private, no-store"
  );

  next();
});

app.use(express.json({ limit: "10kb" }));

app.use(cookieParser());

// Health endpoints.

app.get("/api/v1/health", (_req, res) => {
  res.status(200).json(
    new ApiResponse(
      200,
      {
        timestamp: new Date().toISOString(),
      },
      "FinLedger API is running"
    )
  );
});

app.get("/api/v1/health/live", liveness);

app.get("/api/v1/health/ready", readiness);

// API rate limiting.

app.use("/api/v1", globalRateLimiter);

// API routes.

app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/accounts", accountRoutes);

app.use("/api/v1/transactions", transactionRoutes);

app.use("/api/v1/notifications", notificationRoutes);

app.use("/api/v1/statements", statementRoutes);

app.use("/api/v1/analytics", analyticsRoutes);

// Unknown API routes must return JSON, not React HTML.

app.use("/api", (_req, _res, next) => {
  next(new ApiError(404, "API route not found"));
});

// Serve compiled React frontend in production.

if (env.NODE_ENV === "production") {
  const currentDirectory = path.dirname(
    fileURLToPath(import.meta.url)
  );

  const clientDirectory = path.resolve(
    currentDirectory,
    "../../client/dist"
  );

  app.use(
    express.static(clientDirectory, {
      index: false,

      setHeaders(res, filePath) {
        if (
          filePath.includes(
            `${path.sep}assets${path.sep}`
          )
        ) {
          res.setHeader(
            "Cache-Control",
            "public, max-age=31536000, immutable"
          );
        } else {
          res.setHeader(
            "Cache-Control",
            "no-cache"
          );
        }
      },
    })
  );

  // React Router fallback.

  app.get("/{*splat}", (req, res, next) => {
    if (
      path.extname(req.path) ||
      !req.accepts("html")
    ) {
      return next(
        new ApiError(404, "Route not found")
      );
    }

    res.setHeader(
      "Cache-Control",
      "no-cache"
    );

    res.sendFile(
      path.join(clientDirectory, "index.html")
    );
  });
}

// Global 404 handler.

app.use((_req, _res, next) => {
  next(new ApiError(404, "Route not found"));
});

// Global error handler.

app.use(errorHandler);

export default app;