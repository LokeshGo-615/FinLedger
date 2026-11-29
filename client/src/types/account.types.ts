export type AccountType = "SAVINGS" | "CURRENT";

export type AccountStatus =
  | "ACTIVE"
  | "FROZEN"
  | "CLOSED";

export interface Account {
  _id?: string;
  id?: string;
  accountNumber: string;
  accountType: AccountType;
  balance: number;
  currency: "INR";
  status: AccountStatus;
  createdAt: string;
  updatedAt?: string;
  closedAt?: string | null;
}

export interface CreateAccountPayload {
  accountType: AccountType;
}