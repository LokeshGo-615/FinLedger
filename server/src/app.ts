import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import {
  liveness,
  readiness,
} from "./modules/health/health.controller.js";
import { env } from "./config/env.js";

import authRoutes from "./modules/auth/auth.routes.js";
import accountRoutes from "./modules/account/account.routes.js";
import transactionRoutes from "./modules/transactions/transaction.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import statementRoutes from "./modules/statements/statement.routes.js";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";

import { ApiResponse } from "./utils/ApiResponse.js";
import { ApiError } from "./utils/ApiError.js";

import { errorHandler } from "./middleware/error.middleware.js";
import { requestLogger } from "./middleware/requestLogger.middleware.js";

import {
  globalRateLimiter,
} from "./middleware/distributedRateLimit.js";

const app = express();

app.disable("x-powered-by");

app.use(requestLogger);

app.use(helmet());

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

app.use("/api/v1", (_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});

app.use(express.json({ limit: "10kb" }));

app.use(cookieParser());

app.get("/api/v1/health", (_req, res) => {
  res.status(200).json(
    new ApiResponse(
      200,
      { timestamp: new Date().toISOString() },
      "FinLedger API is running"
    )
  );
});
app.get("/api/v1/health/live", liveness);

app.get("/api/v1/health/ready", readiness);

app.use("/api/v1", globalRateLimiter);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/accounts", accountRoutes);
app.use("/api/v1/transactions", transactionRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/statements", statementRoutes);
app.use("/api/v1/analytics", analyticsRoutes);

app.use((_req, _res, next) => {
  next(new ApiError(404, "Route not found"));
});

app.use(errorHandler);

export default app;