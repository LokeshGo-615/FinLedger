import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { transactionApi} from "../api/transaction.api";
import { useAuthStore } from "../store/auth.store";

import type {
  DepositPayload,
  TransferPayload,
} from "../types/transaction.types";

type TransactionRequest =
  | {
      mode: "deposit" | "withdraw";
      payload: DepositPayload;
      key: string;
    }
  | {
      mode: "transfer";
      payload: TransferPayload;
      key: string;
    };

export function useTransactionMutation() {
  const client = useQueryClient();
  const userId = useAuthStore(state => state.user?.id);

  return useMutation({
    mutationFn: (request: TransactionRequest) => {
      if (request.mode === "transfer") {
        return transactionApi.transfer(
          request.payload,
          request.key
        );
      }

      if (request.mode === "deposit") {
        return transactionApi.deposit(
          request.payload,
          request.key
        );
      }

      return transactionApi.withdraw(
        request.payload,
        request.key
      );
    },

    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: ["finledger", userId],
      });
    },
  });
}