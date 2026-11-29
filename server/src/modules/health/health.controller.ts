import mongoose from "mongoose";

import type { RequestHandler } from "express";

import { env } from "../../config/env.js";
import { getRedis } from "../../config/redis.js";

export const liveness: RequestHandler = (
  _req,
  res
) => {
  res.status(200).json({
    success: true,
    status: "alive",
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
  });
};

export const readiness: RequestHandler = async (
  _req,
  res
) => {
  let databaseReady = false;

  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db?.command(
        { ping: 1 },
        { timeoutMS: 2000 }
      );

      databaseReady = true;
    }
  } catch {
    databaseReady = false;
  }

  let redisReady = !env.REDIS_ENABLED;

  if (env.REDIS_ENABLED) {
    try {
      const redis = getRedis();

      redisReady =
        redis?.status === "ready" &&
        (await redis.ping()) === "PONG";
    } catch {
      redisReady = false;
    }
  }

  const ready = databaseReady && redisReady;

  res.status(ready ? 200 : 503).json({
    success: ready,
    status: ready ? "ready" : "unavailable",

    checks: {
      database: databaseReady ? "up" : "down",

      redis: !env.REDIS_ENABLED
        ? "disabled"
        : redisReady
          ? "up"
          : "down",
    },

    timestamp: new Date().toISOString(),
  });
};