import {
  REDIS_NAMESPACE
} from "../config/redisNamespace.js";

export const QUEUE_NAMES = {
  NOTIFICATIONS:
    `finledger-${REDIS_NAMESPACE}-notifications`,

  STATEMENTS:
    `finledger-${REDIS_NAMESPACE}-statements`,
} as const;

export const JOB_NAMES = {
  TRANSACTION_NOTIFICATION:
    "transaction-notification",

  GENERATE_STATEMENT:
    "generate-statement",
} as const;