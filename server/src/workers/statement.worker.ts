import { Worker } from "bullmq";

import { createQueueConnection } from "../config/queueRedis.js";

import {
  QUEUE_NAMES,
  JOB_NAMES,
} from "../queues/queue.names.js";

import {
  generateStatement,
} from "../modules/statements/statement.service.js";

import { logger } from "../utils/logger.js";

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

      const finalAttempt =
        job.attemptsMade + 1 >=
        (job.opts.attempts ?? 1);

      await generateStatement(
        job.data.statementId,
        finalAttempt,
      );
    },

    {
      connection,
      concurrency: 1,
    }
  );

  worker.on("completed", job => {
    logger.info(
      {
        jobId: job.id,
        statementId: job.data.statementId,
      },
      "Statement queue job completed"
    );
  });

  worker.on("failed", job => {
    logger.warn(
      {
        jobId: job?.id,
        statementId: job?.data.statementId,
        attemptsMade: job?.attemptsMade,
        maxAttempts: job?.opts.attempts ?? 1,
      },
      "Statement job failed"
    );
  });

  worker.on("error", () => {
    logger.error("Statement worker error");
  });

  return {
    worker,

    async close() {
      try {
        await worker.close();

        logger.info("Statement worker closed");
      } finally {
        connection.disconnect();
      }
    },
  };
}