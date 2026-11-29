import { Schema, model } from "mongoose";
import type { IOutboxEvent } from "./outbox.types.js";

const outboxSchema = new Schema<IOutboxEvent>(
  {
    eventType: {
      type: String,
      enum: ["TRANSACTION_COMPLETED"],
      required: true,
      immutable: true,
    },

    transactionId: {
      type: Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
      immutable: true,
    },

    status: {
      type: String,
      enum: [
        "PENDING",
        "PROCESSING",
        "PUBLISHED",
        "COMPLETED",
        "FAILED",
      ],
      default: "PENDING",
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    nextAttemptAt: {
      type: Date,
      default: Date.now,
    },

    lockedUntil: {
      type: Date,
      default: null,
    },

    lockToken: {
      type: String,
      default: null,
    },

    publishedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    lastError: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

outboxSchema.index(
  { transactionId: 1, eventType: 1 },
  { unique: true }
);

outboxSchema.index({
  status: 1,
  nextAttemptAt: 1,
});

outboxSchema.index({
  status: 1,
  lockedUntil: 1,
});

outboxSchema.index({
  status: 1,
  publishedAt: 1,
});

export const OutboxEvent = model<IOutboxEvent>(
  "OutboxEvent",
  outboxSchema
);