export const QUEUE_NAMES = {
  NOTIFICATIONS: "finledger-notifications",
  STATEMENTS: "finledger-statements",
} as const;

export const JOB_NAMES = {
  TRANSACTION_NOTIFICATION: "transaction-notification",
  GENERATE_STATEMENT: "generate-statement",
} as const;