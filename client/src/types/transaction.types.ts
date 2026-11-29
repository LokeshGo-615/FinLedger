export type TransactionType =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "TRANSFER";

export type TransactionDirection =
  | "INCOMING"
  | "OUTGOING";

export interface Transaction {
  _id?: string;
  id?: string;
  type: TransactionType;
  sourceAccountId?: string | null;
  destinationAccountId?: string | null;
  amount: number;
  currency: "INR";
  status: "COMPLETED";
  createdAt: string;
}

export interface DepositPayload {
  accountId: string;
  amount: string;
}

export type WithdrawalPayload = DepositPayload;

export interface TransferPayload {
  sourceAccountId: string;
  destinationAccountId: string;
  amount: string;
}

export interface TransactionFilters {
  limit?: number;
  cursor?: string;
  type?: TransactionType;
  direction?: TransactionDirection;
  accountId?: string;
  sort?: "asc" | "desc";
  fromDate?: string;
  toDate?: string;
}

export interface TransactionHistory {
  transactions: Transaction[];

  pagination: {
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
  };
}