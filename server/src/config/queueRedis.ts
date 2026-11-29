import { Redis } from "ioredis";
import { env } from "./env.js";

export function createQueueConnection(
  isWorker = false
): Redis {
  if (!env.QUEUE_ENABLED || !env.QUEUE_REDIS_URL) {
    throw new Error("Queue Redis is not configured");
  }

  const connection = new Redis(env.QUEUE_REDIS_URL, {
    maxRetriesPerRequest: isWorker ? null : 1,
    enableOfflineQueue: isWorker,
    connectTimeout: 5000,
    retryStrategy(times) {
      return Math.min(times * 200, 3000);
    },
  });

  connection.on("error", () => {
    console.warn("Queue Redis connection error");
  });

  return connection;
}