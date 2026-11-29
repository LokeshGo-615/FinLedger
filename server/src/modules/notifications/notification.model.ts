
import { Schema, model, Types } from "mongoose";

export interface INotification {
  userId: Types.ObjectId;
  transactionId: Types.ObjectId;
  eventId: Types.ObjectId;

  type: "TRANSACTION";

  title: string;
  message: string;

  isRead: boolean;
  readAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    transactionId: {
      type: Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
      immutable: true,
    },

    eventId: {
      type: Schema.Types.ObjectId,
      ref: "OutboxEvent",
      required: true,
      immutable: true,
    },

    type: {
      type: String,
      enum: ["TRANSACTION"],
      default: "TRANSACTION",
    },

    title: {
      type: String,
      required: true,
      maxlength: 100,
    },

    message: {
      type: String,
      required: true,
      maxlength: 500,
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

notificationSchema.index(
  { userId: 1, eventId: 1 },
  { unique: true }
);

notificationSchema.index({
  userId: 1,
  createdAt: -1,
  _id: -1,
});

notificationSchema.index({
  userId: 1,
  isRead: 1,
});

export const Notification = model<INotification>(
  "Notification",
  notificationSchema
);
