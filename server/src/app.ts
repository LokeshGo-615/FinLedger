
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";
import { env } from "./config/env.js";
import statementRoutes from "./modules/statements/statement.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import accountRoutes from "./modules/account/account.routes.js";
import transactionRoutes from "./modules/transactions/transaction.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";

import { ApiResponse } from "./utils/ApiResponse.js";
import { ApiError } from "./utils/ApiError.js";
import { errorHandler } from "./middleware/error.middleware.js";

import { globalRateLimiter } from "./middleware/distributedRateLimit.js";

const app = express();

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
  })
);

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

// Rate limiter must run before protected API routes.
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
