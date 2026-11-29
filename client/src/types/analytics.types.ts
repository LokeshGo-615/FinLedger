import type { AccountType } from "./account.types";
import type { TransactionType } from "./transaction.types";

export interface CashFlow {
  inflow: number;
  outflow: number;
  netCashFlow: number;
}

export interface DashboardSummary extends CashFlow {
  totalBalance: number;
  totalAccounts: number;
  activeAccounts: number;
  frozenAccounts: number;
  closedAccounts: number;
  totalTransactions: number;
  currency: "INR";
}

export interface MonthlyCashFlow extends CashFlow {
  month: string;
}

export interface TransactionBreakdown {
  type: TransactionType;
  count: number;
  totalAmount: number;
}

export interface AccountDistribution {
  accountType: AccountType;
  count: number;
  totalBalance: number;
}