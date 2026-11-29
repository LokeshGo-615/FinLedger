import type { Types } from "mongoose";

export type OutboxEventType =
  "TRANSACTION_COMPLETED";

export type OutboxStatus =
  | "PENDING"
  | "PROCESSING"
  | "PUBLISHED"
  | "COMPLETED"
  | "FAILED";

export interface IOutboxEvent {
  eventType: OutboxEventType;
  transactionId: Types.ObjectId;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: Date;
  lockedUntil: Date | null;
  lockToken: string | null;
  publishedAt: Date | null;
  completedAt: Date | null;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}