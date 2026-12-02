import {
  getOrSetCache
} from "../../utils/cache.js";

import {
  REDIS_KEY_PREFIX
} from "../../config/redisNamespace.js";

import {
  getMonthlyCashFlow,
  getTransactionBreakdown,
} from "./analytics.service.js";

import type {
  MonthlyCashFlow,
  TransactionBreakdown,
} from "./analytics.types.js";

const ANALYTICS_TTL = 30;

function getPeriodKey() {
  return new Date()
    .toISOString()
    .slice(0, 7);
}

export async function getCachedCashFlow(
  userId: string,
  months: number
) {
  const key =
    `${REDIS_KEY_PREFIX}:analytics:${userId}:` +
    `${getPeriodKey()}:cash-flow:${months}`;

  return getOrSetCache<MonthlyCashFlow[]>(
    key,
    () => getMonthlyCashFlow(userId, months),
    ANALYTICS_TTL
  );
}

export async function getCachedBreakdown(
  userId: string,
  months: number
) {
  const key =
    `${REDIS_KEY_PREFIX}:analytics:${userId}:` +
    `${getPeriodKey()}:breakdown:${months}`;

  return getOrSetCache<TransactionBreakdown[]>(
    key,
    () => getTransactionBreakdown(userId, months),
    ANALYTICS_TTL
  );
}