import process from "node:process";
import mongoose from "mongoose";

import { env } from "../config/env.js";
import { connectDatabase } from "../config/database.js";

import { Notification } from "../modules/notifications/notification.model.js";
import { OutboxEvent } from "../modules/outbox/outbox.model.js";
import { Statement } from "../modules/statements/statement.model.js";

import { createNotificationWorker } from "./notification.worker.js";
import { createStatementWorker } from "./statement.worker.js";

import {
  startOutboxPublisher,
  stopOutboxPublisher,
} from "../modules/outbox/outbox.publisher.js";

import {
  startStatementPublisher,
  stopStatementPublisher,
} from "../modules/statements/statement.publisher.js";

import { closeQueues } from "../queues/queue.service.js";

let notificationWorker:
  ReturnType<typeof createNotificationWorker> | undefined;

let statementWorker:
  ReturnType<typeof createStatementWorker> | undefined;

let shuttingDown = false;

async function shutdown(exitCode = 0) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log("Shutting down workers...");

  const timeout = setTimeout(() => {
    process.exit(1);
  }, 30_000);

  timeout.unref();

  try {
    await Promise.all([
      stopOutboxPublisher(),
      stopStatementPublisher(),
    ]);

    await Promise.all([
      notificationWorker?.close(),
      statementWorker?.close(),
    ]);

    await closeQueues();

    await mongoose.disconnect();

    process.exitCode = exitCode;
  } catch {
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
}

async function startWorkers() {
  if (!env.QUEUE_ENABLED) {
    throw new Error("Background queues are disabled");
  }

  await connectDatabase();

  await Promise.all([
    OutboxEvent.init(),
    Notification.init(),
    Statement.init(),
  ]);

  notificationWorker = createNotificationWorker();

  statementWorker = createStatementWorker();

  await Promise.all([
    notificationWorker.worker.waitUntilReady(),
    statementWorker.worker.waitUntilReady(),
  ]);

  startOutboxPublisher();

  startStatementPublisher();

  console.log("FinLedger background workers started");
}

process.once("SIGINT", () => {
  void shutdown();
});

process.once("SIGTERM", () => {
  void shutdown();
});

void startWorkers().catch((error: unknown) => {
  console.error(
    "ACTUAL WORKER STARTUP ERROR:",
    error instanceof Error ? error.message : "Unknown error"
  );
  void shutdown(1);
});