
import { randomUUID } from "node:crypto";
import { OutboxEvent } from "./outbox.model.js";
import {
  enqueueNotification,
  getNotificationQueue,
} from "../../queues/queue.service.js";
import type { IOutboxEvent } from "./outbox.types.js";

const LOCK_DURATION = 60_000;
const MAX_ATTEMPTS = 10;
const RECONCILE_AFTER = 120_000;

export async function publishNextEvent(): Promise<boolean> {
  const now = new Date();
  const lockToken = randomUUID();

  const event = await OutboxEvent.findOneAndUpdate(
    {
      attempts: { $lt: MAX_ATTEMPTS },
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
            $lte: new Date(Date.now() - RECONCILE_AFTER),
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
      $inc: { attempts: 1 },
    },
    {
      returnDocument: "after",
      sort: { createdAt: 1 },
    }
  );

  if (!event) return false;

  const filter = {
  _id: event._id,
  status: "PROCESSING",
  lockToken,
} satisfies Partial<IOutboxEvent> & {
  _id: typeof event._id;
};

  try {
    const eventId = event._id.toString();

    const queue = getNotificationQueue();

    const existingJob = await queue.getJob(
      `notification-${eventId}`
    );

    if (existingJob) {
      const state = await existingJob.getState();

      if (state === "failed") {
        await existingJob.retry();
      } else if (state === "completed") {
        await existingJob.remove();

        await enqueueNotification({
          eventId,
          transactionId: event.transactionId.toString(),
        });
      }
    } else {
      await enqueueNotification({
        eventId,
        transactionId: event.transactionId.toString(),
      });
    }

    await OutboxEvent.updateOne(filter, {
      $set: {
        status: "PUBLISHED",
        publishedAt: new Date(),
        lockedUntil: null,
        lockToken: null,
        lastError: null,
      },
    });

    return true;

  } catch {
    const failed = event.attempts >= MAX_ATTEMPTS;

    const delay = Math.min(
      1000 * 2 ** event.attempts,
      300_000
    );

    await OutboxEvent.updateOne(filter, {
      $set: {
        status: failed ? "FAILED" : "PENDING",
        nextAttemptAt: new Date(Date.now() + delay),
        lockedUntil: null,
        lockToken: null,
        lastError: "Queue publishing failed",
      },
    });

    return true;
  }
}

let timer: ReturnType<typeof setInterval> | undefined;
let activeRun: Promise<void> | undefined;

async function publishBatch(): Promise<void> {
  // Recover exhausted events after their lease expires.
  await OutboxEvent.updateMany(
    {
      attempts: { $gte: MAX_ATTEMPTS },
      $or: [
        { status: "PENDING" },
        {
          status: "PROCESSING",
          lockedUntil: { $lte: new Date() },
        },
        {
          status: "PUBLISHED",
          publishedAt: {
            $lte: new Date(Date.now() - RECONCILE_AFTER),
          },
        },
      ],
    },
    {
      $set: {
        status: "FAILED",
        lockedUntil: null,
        lockToken: null,
        lastError: "Retry limit reached",
      },
    }
  );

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
        console.error("Outbox publisher failed");
      })
      .finally(() => {
        activeRun = undefined;
      });
  };

  timer = setInterval(tick, 3000);

  tick();

  console.log("Outbox publisher started");
}

export async function stopOutboxPublisher() {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }

  await activeRun;
}
