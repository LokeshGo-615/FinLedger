export interface AnalyticsInput {
  months: number;
}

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
  type: "DEPOSIT" | "WITHDRAWAL" | "TRANSFER";
  count: number;
  totalAmount: number;
}

export interface AccountDistribution {
  accountType: "SAVINGS" | "CURRENT";
  count: number;
  totalBalance: number;
}