import { Types } from "mongoose";

import { Transaction } from "./transaction.model.js";

export async function reconcileTransaction(
  userId: string,
  idempotencyKey: string
) {
  const transaction = await Transaction.findOne({
    userId: new Types.ObjectId(userId),
    idempotencyKey,
  })
    .select(
      "_id type amount currency status " +
      "sourceAccountId destinationAccountId createdAt"
    )
    .read("primary")
    .lean();

  if (!transaction) {
    return {
      status: "UNKNOWN" as const,
      transaction: null,
    };
  }

  return {
    status: "COMPLETED" as const,

    transaction: {
      id: transaction._id.toString(),
      type: transaction.type,
      amount: transaction.amount,
      currency: transaction.currency,
      status: transaction.status,
      sourceAccountId: transaction.sourceAccountId,
      destinationAccountId:
        transaction.destinationAccountId,
      createdAt: transaction.createdAt,
    },
  };
}