import { randomUUID } from "node:crypto";

import { OutboxEvent } from "./outbox.model.js";

import {
  enqueueNotification,
  getNotificationQueue,
} from "../../queues/queue.service.js";

import { logger } from "../../utils/logger.js";

const LOCK_DURATION = 60_000;
const MAX_ATTEMPTS = 10;
const RECONCILE_AFTER = 120_000;

export async function publishNextEvent(): Promise<boolean> {
  const now = new Date();
  const lockToken = randomUUID();

  const event = await OutboxEvent.findOneAndUpdate(
    {
      $or: [
        {
          status: "PENDING",
          nextAttemptAt: { $lte: now },
        },
        {
          status: "PROCESSING",
          lockedUntil: { $lte: now },
        },
        {
          status: "PUBLISHED",
          publishedAt: {
            $lte: new Date(
              Date.now() - RECONCILE_AFTER
            ),
          },
        },
      ],
    },
    {
      $set: {
        status: "PROCESSING",
        lockToken,
        lockedUntil: new Date(
          Date.now() + LOCK_DURATION
        ),
      },
    },
    {
      returnDocument: "after",
      sort: { updatedAt: 1 },
    }
  );

  if (!event) return false;

  const filter = {
    _id: event._id,
    status: "PROCESSING" as const,
    lockToken,
  };

  let attemptRecorded = false;

  const recordAttempt = async () => {
    const result = await OutboxEvent.updateOne(
      {
        ...filter,
        attempts: { $lt: MAX_ATTEMPTS },
      },
      {
        $inc: { attempts: 1 },
      }
    );

    attemptRecorded = result.modifiedCount === 1;

    return attemptRecorded;
  };

  const markPublished = async () => {
    await OutboxEvent.updateOne(filter, {
      $set: {
        status: "PUBLISHED",
        publishedAt: new Date(),
        lockedUntil: null,
        lockToken: null,
        lastError: null,
      },
    });
  };

  const markFailed = async () => {
    await OutboxEvent.updateOne(filter, {
      $set: {
        status: "FAILED",
        lockedUntil: null,
        lockToken: null,
        lastError: "Retry limit reached",
      },
    });
  };

  try {
    const eventId = event._id.toString();

    const queue = getNotificationQueue();

    const existingJob = await queue.getJob(
      `notification-${eventId}`
    );

    if (existingJob) {
      const state = await existingJob.getState();

      if (
        state !== "failed" &&
        state !== "completed" &&
        state !== "unknown"
      ) {
        await markPublished();
        return true;
      }

      if (!(await recordAttempt())) {
        await markFailed();
        return true;
      }

      if (state === "failed") {
        await existingJob.retry();
      } else {
        await existingJob.remove();

        await enqueueNotification({
          eventId,
          transactionId:
            event.transactionId.toString(),
        });
      }
    } else {
      if (!(await recordAttempt())) {
        await markFailed();
        return true;
      }

      await enqueueNotification({
        eventId,
        transactionId:
          event.transactionId.toString(),
      });
    }

    await markPublished();

    return true;
  } catch {
    const attempts =
      event.attempts + (attemptRecorded ? 1 : 0);

    const delay = Math.min(
      1000 * 2 ** Math.min(attempts, 10),
      300_000
    );

    await OutboxEvent.updateOne(filter, {
      $set: {
        status: "PENDING",
        nextAttemptAt: new Date(
          Date.now() + delay
        ),
        lockedUntil: null,
        lockToken: null,
        lastError: "Queue publishing failed",
      },
    });

    logger.warn(
      { eventId: event._id.toString() },
      "Outbox publishing will be retried"
    );

    return true;
  }
}

let timer: ReturnType<typeof setInterval> | undefined;
let activeRun: Promise<void> | undefined;

async function publishBatch(): Promise<void> {
  for (let i = 0; i < 20; i++) {
    const published = await publishNextEvent();

    if (!published) break;
  }
}

export function startOutboxPublisher() {
  if (timer) return;

  const tick = () => {
    if (activeRun) return;

    activeRun = publishBatch()
      .catch(() => {
        logger.error("Outbox publisher failed");
      })
      .finally(() => {
        activeRun = undefined;
      });
  };

  timer = setInterval(tick, 3000);

  tick();

  logger.info("Outbox publisher started");
}

export async function stopOutboxPublisher() {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }

  await activeRun;
}