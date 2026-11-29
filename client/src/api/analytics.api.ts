import { api } from "./axios";

import type { ApiResponse } from "../types/api.types";

import type {
  DashboardSummary,
  MonthlyCashFlow,
  TransactionBreakdown,
  AccountDistribution,
} from "../types/analytics.types";

export const analyticsApi = {
  async getDashboard() {
    const response = await api.get<
      ApiResponse<DashboardSummary>
    >("/analytics/dashboard");

    return response.data.data;
  },

  async getCashFlow(months = 6) {
    const response = await api.get<
      ApiResponse<MonthlyCashFlow[]>
    >("/analytics/cash-flow", {
      params: { months },
    });

    return response.data.data;
  },

  async getBreakdown(months = 6) {
    const response = await api.get<
      ApiResponse<TransactionBreakdown[]>
    >("/analytics/breakdown", {
      params: { months },
    });

    return response.data.data;
  },

  async getDistribution() {
    const response = await api.get<
      ApiResponse<AccountDistribution[]>
    >("/analytics/account-distribution");

    return response.data.data;
  },
};