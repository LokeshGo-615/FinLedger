
import { Worker } from "bullmq";

import { createQueueConnection } from "../config/queueRedis.js";
import { QUEUE_NAMES, JOB_NAMES } from "../queues/queue.names.js";
import {
  processTransactionNotification,
} from "../modules/notifications/notification.service.js";

interface NotificationJob {
  eventId: string;
  transactionId: string;
}

export function createNotificationWorker() {
  const connection = createQueueConnection(true);

  const worker = new Worker<NotificationJob>(
    QUEUE_NAMES.NOTIFICATIONS,

    async job => {
      if (job.name !== JOB_NAMES.TRANSACTION_NOTIFICATION) {
        throw new Error("Unsupported notification job");
      }

      await processTransactionNotification(
        job.data.eventId,
        job.data.transactionId
      );
    },

    {
      connection,
      concurrency: 3,
    }
  );

  worker.on("completed", job => {
    console.log(`Notification job completed: ${job.id}`);
  });

  worker.on("failed", job => {
    console.error(`Notification job failed: ${job?.id}`);
  });

  worker.on("error", () => {
    console.error("Notification worker error");
  });

  return {
    worker,

    async close() {
      try {
        await worker.close();
      } finally {
        connection.disconnect();
      }
    },
  };
}
