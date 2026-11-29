export type TransactionMode =
  | "deposit"
  | "withdraw"
  | "transfer";

export interface TransactionAttempt {
  key: string;
  fingerprint: string;
  mode: TransactionMode;
  accountId: string;
  destination: string;
  amount: string;
  createdAt: string;
}

function storageKey(userId: string) {
  return `finledger:pending-transaction:${userId}`;
}

export function getPendingAttempt(
  userId: string
): TransactionAttempt | null {
  const raw = localStorage.getItem(
    storageKey(userId)
  );

  if (!raw) return null;

  return JSON.parse(raw) as TransactionAttempt;
}

export function savePendingAttempt(
  userId: string,
  attempt: TransactionAttempt
): void {
  localStorage.setItem(
    storageKey(userId),
    JSON.stringify(attempt)
  );
}

export function clearPendingAttempt(
  userId: string
): void {
  localStorage.removeItem(
    storageKey(userId)
  );
}