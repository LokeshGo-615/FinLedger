import { Worker } from "bullmq";

import { createQueueConnection } from "../config/queueRedis.js";
import { QUEUE_NAMES, JOB_NAMES } from "../queues/queue.names.js";

import { Statement } from "../modules/statements/statement.model.js";

import {
  generateStatement,
} from "../modules/statements/statement.service.js";

interface StatementJob {
  statementId: string;
}

export function createStatementWorker() {
  const connection = createQueueConnection(true);

  const worker = new Worker<StatementJob>(
    QUEUE_NAMES.STATEMENTS,

    async job => {
      if (job.name !== JOB_NAMES.GENERATE_STATEMENT) {
        throw new Error("Unsupported statement job");
      }

      try {
        await generateStatement(job.data.statementId);
      } catch (error) {
        const finalAttempt =
          job.attemptsMade + 1 >=
          (job.opts.attempts ?? 1);

        if (finalAttempt) {
          await Statement.updateOne(
            {
              _id: job.data.statementId,
              status: { $in: ["PENDING", "PROCESSING"] },
            },
            {
              $set: {
                status: "FAILED",
                error: "Statement generation failed",
              },
            }
          );
        }

        throw error;
      }
    },

    {
      connection,
      concurrency: 1,
    }
  );

  worker.on("completed", job => {
    console.log(`Statement job completed: ${job.id}`);
  });

  worker.on("failed", job => {
    console.error(`Statement job failed: ${job?.id}`);
  });

  worker.on("error", () => {
    console.error("Statement worker error");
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