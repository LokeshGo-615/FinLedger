import type { ClientSession, Types } from "mongoose";
import { OutboxEvent } from "./outbox.model.js";

export async function createTransactionEvent(
  transactionId: Types.ObjectId,
  session: ClientSession
) {
  const [event] = await OutboxEvent.create(
    [
      {
        eventType: "TRANSACTION_COMPLETED",
        transactionId,
        status: "PENDING",
        attempts: 0,
        nextAttemptAt: new Date(),
      },
    ],
    { session }
  );

  if (!event) {
    throw new Error("Failed to create outbox event");
  }

  return event;
}