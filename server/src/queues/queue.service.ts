import { Queue } from "bullmq";
import type { Redis } from "ioredis";
import { createQueueConnection } from "../config/queueRedis.js";
import { QUEUE_NAMES, JOB_NAMES } from "./queue.names.js";

interface NotificationJob {
  eventId: string;
  transactionId: string;
}

interface StatementJob {
  statementId: string;
}

let connection: Redis | undefined;

let notificationQueue: Queue<NotificationJob> | undefined;
let statementQueue: Queue<StatementJob> | undefined;

function getConnection() {
  connection ??= createQueueConnection();
  return connection;
}

const defaultJobOptions = {
  attempts: 5,
  backoff: {
    type: "exponential" as const,
    delay: 2000,
  },
  removeOnComplete: {
    age: 86400,
    count: 1000,
  },
  removeOnFail: {
    age: 604800,
    count: 1000,
  },
};

export function getNotificationQueue() {
  notificationQueue ??= new Queue<NotificationJob>(
    QUEUE_NAMES.NOTIFICATIONS,
    {
      connection: getConnection(),
      defaultJobOptions,
    }
  );

  return notificationQueue;
}

export function getStatementQueue() {
  statementQueue ??= new Queue<StatementJob>(
    QUEUE_NAMES.STATEMENTS,
    {
      connection: getConnection(),
      defaultJobOptions,
    }
  );

  return statementQueue;
}

export async function enqueueNotification(
  data: NotificationJob
) {
  return getNotificationQueue().add(
    JOB_NAMES.TRANSACTION_NOTIFICATION,
    data,
    {
      jobId: `notification-${data.eventId}`,
    }
  );
}

export async function enqueueStatement(
  data: StatementJob
) {
  return getStatementQueue().add(
    JOB_NAMES.GENERATE_STATEMENT,
    data,
    {
      jobId: `statement-${data.statementId}`,
    }
  );
}

export async function closeQueues() {
  try {
    await Promise.allSettled([
      notificationQueue?.close(),
      statementQueue?.close(),
    ]);
  } finally {
    connection?.disconnect();

    notificationQueue = undefined;
    statementQueue = undefined;
    connection = undefined;
  }
}