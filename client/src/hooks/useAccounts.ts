import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { accountApi } from "../api/account.api";
import { useAuthStore } from "../store/auth.store";

export function useAccounts() {
  const userId = useAuthStore(state => state.user?.id);

  return useQuery({
    queryKey: ["finledger", userId, "accounts"],
    queryFn: () => accountApi.getAccounts(),
    enabled: Boolean(userId),
  });
}

export function useAccount(accountId: string) {
  const userId = useAuthStore(state => state.user?.id);

  return useQuery({
    queryKey: ["finledger", userId, "accounts", accountId],
    queryFn: () => accountApi.getAccount(accountId),
    enabled: Boolean(userId && accountId),
  });
}

export function useCreateAccount() {
  const client = useQueryClient();
  const userId = useAuthStore(state => state.user?.id);

  return useMutation({
    mutationFn: accountApi.createAccount,

    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: ["finledger", userId],
      });
    },
  });
}

export function useCloseAccount() {
  const client = useQueryClient();
  const userId = useAuthStore(state => state.user?.id);

  return useMutation({
    mutationFn: accountApi.closeAccount,

    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: ["finledger", userId],
      });
    },
  });
}