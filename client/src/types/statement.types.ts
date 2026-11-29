export type StatementStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface Statement {
  _id?: string;
  id?: string;
  accountId: string;
  fromDate: string;
  toDate: string;
  status: StatementStatus;
  error?: string | null;
  completedAt?: string | null;
  createdAt?: string;
}

export interface StatementPayload {
  accountId: string;
  fromDate: string;
  toDate: string;
}