
import { Types } from "mongoose";

import { Account } from "../account/account.model.js";
import { Transaction } from "../transactions/transaction.model.js";

import type {
  DashboardSummary,
  MonthlyCashFlow,
  TransactionBreakdown,
  AccountDistribution,
} from "./analytics.types.js";

async function getOwnedAccountIds(userId: string) {
  const accounts = await Account.find({
    userId: new Types.ObjectId(userId),
  }).select("_id").lean();

  return accounts.map(account => account._id);
}

function getMonthStart(offset = 0): Date {
  const now = new Date();

  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth() + offset,
      1
    )
  );
}

function getOwnershipMatch(accountIds: Types.ObjectId[]) {
  return {
    status: "COMPLETED" as const,
    $or: [
      { sourceAccountId: { $in: accountIds } },
      { destinationAccountId: { $in: accountIds } },
    ],
  };
}

function getCashFlowExpressions(
  accountIds: Types.ObjectId[]
) {
  const sourceOwned = {
    $in: ["$sourceAccountId", accountIds],
  };

  const destinationOwned = {
    $in: ["$destinationAccountId", accountIds],
  };

  return {
    inflow: {
      $sum: {
        $cond: [
          {
            $and: [
              destinationOwned,
              { $not: [sourceOwned] },
            ],
          },
          "$amount",
          0,
        ],
      },
    },

    outflow: {
      $sum: {
        $cond: [
          {
            $and: [
              sourceOwned,
              { $not: [destinationOwned] },
            ],
          },
          "$amount",
          0,
        ],
      },
    },
  };
}

// 1. Dashboard summary

export async function getDashboardSummary(
  userId: string
): Promise<DashboardSummary> {
  const ownerId = new Types.ObjectId(userId);

  const accountIds = await getOwnedAccountIds(userId);

  const [accountStats, transactionStats, totalTransactions] =
    await Promise.all([
      Account.aggregate([
        {
          $match: { userId: ownerId },
        },
        {
          $group: {
            _id: null,

            totalBalance: { $sum: "$balance" },

            totalAccounts: { $sum: 1 },

            activeAccounts: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "ACTIVE"] },
                  1,
                  0,
                ],
              },
            },

            frozenAccounts: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "FROZEN"] },
                  1,
                  0,
                ],
              },
            },

            closedAccounts: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "CLOSED"] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),

      Transaction.aggregate([
        {
          $match: {
            ...getOwnershipMatch(accountIds),
            createdAt: {
              $gte: getMonthStart(),
              $lt: getMonthStart(1),
            },
          },
        },
        {
          $group: {
            _id: null,
            ...getCashFlowExpressions(accountIds),
          },
        },
      ]),

      Transaction.countDocuments(
        getOwnershipMatch(accountIds)
      ),
    ]);

  const accounts = accountStats[0];
  const transactions = transactionStats[0];

  const inflow: number = transactions?.inflow ?? 0;
  const outflow: number = transactions?.outflow ?? 0;

  return {
    totalBalance: accounts?.totalBalance ?? 0,
    totalAccounts: accounts?.totalAccounts ?? 0,
    activeAccounts: accounts?.activeAccounts ?? 0,
    frozenAccounts: accounts?.frozenAccounts ?? 0,
    closedAccounts: accounts?.closedAccounts ?? 0,

    totalTransactions,

    inflow,
    outflow,
    netCashFlow: inflow - outflow,

    currency: "INR",
  };
}

// 2. Monthly cash flow

export async function getMonthlyCashFlow(
  userId: string,
  months: number
): Promise<MonthlyCashFlow[]> {
  const accountIds = await getOwnedAccountIds(userId);

  const results = await Transaction.aggregate([
    {
      $match: {
        ...getOwnershipMatch(accountIds),

        createdAt: {
          $gte: getMonthStart(-(months - 1)),
          $lt: getMonthStart(1),
        },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m",
            date: "$createdAt",
            timezone: "UTC",
          },
        },

        ...getCashFlowExpressions(accountIds),
      },
    },
    {
      $sort: { _id: 1 },
    },
  ]);

  const resultMap = new Map(
    results.map(item => [item._id, item])
  );

  const cashFlow: MonthlyCashFlow[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const month = getMonthStart(-i)
      .toISOString()
      .slice(0, 7);

    const result = resultMap.get(month);

    const inflow: number = result?.inflow ?? 0;
    const outflow: number = result?.outflow ?? 0;

    cashFlow.push({
      month,
      inflow,
      outflow,
      netCashFlow: inflow - outflow,
    });
  }

  return cashFlow;
}

// 3. Transaction breakdown

export async function getTransactionBreakdown(
  userId: string,
  months: number
): Promise<TransactionBreakdown[]> {
  const accountIds = await getOwnedAccountIds(userId);

  const results = await Transaction.aggregate([
    {
      $match: {
        ...getOwnershipMatch(accountIds),

        createdAt: {
          $gte: getMonthStart(-(months - 1)),
          $lt: getMonthStart(1),
        },
      },
    },
    {
      $group: {
        _id: "$type",
        count: { $sum: 1 },
        totalAmount: { $sum: "$amount" },
      },
    },
  ]);

  const types = [
    "DEPOSIT",
    "WITHDRAWAL",
    "TRANSFER",
  ] as const;

  return types.map(type => {
    const result = results.find(
      item => item._id === type
    );

    return {
      type,
      count: result?.count ?? 0,
      totalAmount: result?.totalAmount ?? 0,
    };
  });
}

// 4. Account distribution

export async function getAccountDistribution(
  userId: string
): Promise<AccountDistribution[]> {
  const results = await Account.aggregate([
    {
      $match: {
        userId: new Types.ObjectId(userId),
        status: { $ne: "CLOSED" },
      },
    },
    {
      $group: {
        _id: "$accountType",
        count: { $sum: 1 },
        totalBalance: { $sum: "$balance" },
      },
    },
  ]);

  const types = ["SAVINGS", "CURRENT"] as const;

  return types.map(accountType => {
    const result = results.find(
      item => item._id === accountType
    );

    return {
      accountType,
      count: result?.count ?? 0,
      totalBalance: result?.totalBalance ?? 0,
    };
  });
}
