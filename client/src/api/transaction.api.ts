import { api } from "./axios";

import type { ApiResponse } from "../types/api.types";

import type {
  Transaction,
  DepositPayload,
  WithdrawalPayload,
  TransferPayload,
  TransactionFilters,
  TransactionHistory,
} from "../types/transaction.types";

export const transactionApi = {
  async deposit(
    payload: DepositPayload,
    idempotencyKey: string
  ) {
    const response = await api.post<ApiResponse<Transaction>>(
      "/transactions/deposit",
      payload,
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      }
    );

    return response.data.data;
  },

  async withdraw(
    payload: WithdrawalPayload,
    idempotencyKey: string
  ) {
    const response = await api.post<ApiResponse<Transaction>>(
      "/transactions/withdraw",
      payload,
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      }
    );

    return response.data.data;
  },

  async transfer(
    payload: TransferPayload,
    idempotencyKey: string
  ) {
    const response = await api.post<ApiResponse<Transaction>>(
      "/transactions/transfer",
      payload,
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      }
    );

    return response.data.data;
  },

  async getTransactions(
    filters: TransactionFilters = {}
  ) {
    const response = await api.get<ApiResponse<TransactionHistory>>(
      "/transactions",
      {
        params: filters,
      }
    );

    return response.data.data;
  },

  async getTransaction(transactionId: string) {
    const response = await api.get<ApiResponse<Transaction>>(
      `/transactions/${transactionId}`
    );

    return response.data.data;
  },

  async reconcile(key: string) {
  const response = await api.get<
    ApiResponse<{
      status: "COMPLETED" | "UNKNOWN";
      transaction: Transaction | null;
    }>
  >("/transactions/reconcile", {
    headers: {
      "Idempotency-Key": key,
    },
  });

  return response.data.data;
},
};