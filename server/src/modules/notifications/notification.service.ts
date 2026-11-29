
import mongoose, { Types } from "mongoose";

import { Notification } from "./notification.model.js";
import { OutboxEvent } from "../outbox/outbox.model.js";
import { Transaction } from "../transactions/transaction.model.js";
import { Account } from "../account/account.model.js";
import { ApiError } from "../../utils/ApiError.js";

export async function processTransactionNotification(
  eventId: string,
  transactionId: string
) {
  await mongoose.connection.transaction(async session => {
    const event = await OutboxEvent.findOne({
      _id: eventId,
      transactionId,
    }).session(session);

    if (!event) {
      throw new Error("Outbox event not found");
    }

    if (event.status === "COMPLETED") return;

    const transaction = await Transaction.findById(
      transactionId
    ).session(session);

    if (!transaction) {
      throw new Error("Transaction not found");
    }

    const amount = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(transaction.amount / 100);

    const recipients = new Map<string, {
      title: string;
      message: string;
    }>();

    if (transaction.type === "DEPOSIT") {
      recipients.set(transaction.userId.toString(), {
        title: "Deposit successful",
        message: `${amount} credited to your account.`,
      });
    }

    if (transaction.type === "WITHDRAWAL") {
      recipients.set(transaction.userId.toString(), {
        title: "Withdrawal successful",
        message: `${amount} debited from your account.`,
      });
    }

    if (transaction.type === "TRANSFER") {
      const receiver = await Account.findById(
        transaction.destinationAccountId
      ).session(session);

      if (!receiver) {
        throw new Error("Receiver account not found");
      }

      const senderId = transaction.userId.toString();
      const receiverId = receiver.userId.toString();

      if (senderId === receiverId) {
        recipients.set(senderId, {
          title: "Internal transfer successful",
          message: `${amount} transferred between your accounts.`,
        });
      } else {
        recipients.set(senderId, {
          title: "Transfer successful",
          message: `${amount} sent successfully.`,
        });

        recipients.set(receiverId, {
          title: "Money received",
          message: `${amount} credited to your account.`,
        });
      }
    }

    for (const [userId, content] of recipients) {
      await Notification.updateOne(
        {
          userId: new Types.ObjectId(userId),
          eventId: event._id,
        },
        {
          $setOnInsert: {
            userId: new Types.ObjectId(userId),
            eventId: event._id,
            transactionId: transaction._id,
            type: "TRANSACTION",
            title: content.title,
            message: content.message,
            isRead: false,
            readAt: null,
          },
        },
        {
          upsert: true,
          session,
        }
      );
    }

    await OutboxEvent.updateOne(
      { _id: event._id },
      {
        $set: {
          status: "COMPLETED",
          completedAt: new Date(),
          lockedUntil: null,
          lockToken: null,
          lastError: null,
        },
      },
      { session }
    );
  });
}

export async function getNotifications(
  userId: string,
  limit = 20
) {
  return Notification.find({
    userId: new Types.ObjectId(userId),
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .select("-eventId -userId")
    .lean();
}

export async function getUnreadCount(userId: string) {
  return Notification.countDocuments({
    userId: new Types.ObjectId(userId),
    isRead: false,
  });
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string
) {
  const filter = {
    _id: new Types.ObjectId(notificationId),
    userId: new Types.ObjectId(userId),
  };

  const notification = await Notification.findOneAndUpdate(
    { ...filter, isRead: false },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  const result = notification ??
    await Notification.findOne(filter);

  if (!result) {
    throw new ApiError(404, "Notification not found");
  }

  return {
    id: result._id,
    isRead: result.isRead,
    readAt: result.readAt,
  };
}

export async function markAllNotificationsAsRead(
  userId: string
) {
  const result = await Notification.updateMany(
    {
      userId: new Types.ObjectId(userId),
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );

  return { updatedCount: result.modifiedCount };
}
 