import { useQuery } from "@tanstack/react-query";

import { analyticsApi } from "../api/analytics.api";
import { useAuthStore } from "../store/auth.store";

export function useDashboard() {
  const userId = useAuthStore(state => state.user?.id);

  return useQuery({
    queryKey: ["finledger", userId, "analytics", "dashboard"],
    queryFn: () => analyticsApi.getDashboard(),
    enabled: Boolean(userId),
    staleTime: 10_000,
  });
}

export function useCashFlow(months = 6) {
  const userId = useAuthStore(state => state.user?.id);

  return useQuery({
    queryKey: ["finledger", userId, "analytics", "cash-flow", months],
    queryFn: () => analyticsApi.getCashFlow(months),
    enabled: Boolean(userId),
    refetchInterval: 30_000,
  });
}

export function useBreakdown(months = 6) {
  const userId = useAuthStore(state => state.user?.id);

  return useQuery({
    queryKey: ["finledger", userId, "analytics", "breakdown", months],
    queryFn: () => analyticsApi.getBreakdown(months),
    enabled: Boolean(userId),
    refetchInterval: 30_000,
  });
}

export function useDistribution() {
  const userId = useAuthStore(state => state.user?.id);

  return useQuery({
    queryKey: ["finledger", userId, "analytics", "distribution"],
    queryFn: () => analyticsApi.getDistribution(),
    enabled: Boolean(userId),
  });
}