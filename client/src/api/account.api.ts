import { api } from "./axios";

import type { ApiResponse } from "../types/api.types";

import type {
  Account,
  CreateAccountPayload,
} from "../types/account.types";

export const accountApi = {
  async getAccounts() {
    const response = await api.get<
      ApiResponse<Account[]>
    >("/accounts");

    return response.data.data;
  },

  async getAccount(accountId: string) {
    const response = await api.get<
      ApiResponse<Account>
    >(`/accounts/${accountId}`);

    return response.data.data;
  },

  async createAccount(payload: CreateAccountPayload) {
    const response = await api.post<
      ApiResponse<Account>
    >("/accounts", payload);

    return response.data.data;
  },

  async closeAccount(accountId: string) {
    const response = await api.patch<
      ApiResponse<Account>
    >(`/accounts/${accountId}/close`);

    return response.data.data;
  },
};