
import process from "node:process";
import mongoose from "mongoose";

import type { Server } from "node:http";

import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";

import {
  connectRedis,
  disconnectRedis,
} from "./config/redis.js";

import { OutboxEvent } from "./modules/outbox/outbox.model.js";

let server: Server | undefined;
let shuttingDown = false;

async function shutdown(exitCode = 0) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log("Shutting down FinLedger server...");

  const timeout = setTimeout(() => {
    process.exit(1);
  }, 30_000);

  timeout.unref();

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close(error => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await disconnectRedis();

    await mongoose.disconnect();

    process.exitCode = exitCode;

  } catch {
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer(): Promise<void> {
  await connectDatabase();

  await OutboxEvent.init();

  if (env.REDIS_ENABLED) {
    const ready = await connectRedis();

    if (!ready) {
      throw new Error("Redis startup check failed");
    }

    console.log("Redis is ready");
  }

  // Import app after Redis initialization.
  const { default: app } = await import("./app.js");

  server = app.listen(env.PORT, () => {
    console.log(
      `FinLedger server running on port ${env.PORT}`
    );
  });

  server.on("error", () => {
    console.error("HTTP server error");
    void shutdown(1);
  });
}

process.once("SIGINT", () => {
  void shutdown();
});

process.once("SIGTERM", () => {
  void shutdown();
});

void startServer().catch((error: unknown) => {
  console.error(
    "ACTUAL API STARTUP ERROR:",
    error instanceof Error ? error.message : "Unknown error"
  );
  void shutdown(1);
});
