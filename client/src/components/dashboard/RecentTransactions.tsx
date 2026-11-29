import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowRight,
} from "lucide-react";

import { transactionApi } from "../../api/transaction.api";
import { useAuthStore } from "../../store/auth.store";
import { formatCurrency } from "../../utils/currency";
import { formatDateTime } from "../../utils/date";

import {
  Panel,
  LoadingState,
  ErrorState,
  EmptyState,
} from "./DashboardUI";

export function RecentTransactions() {
  const userId = useAuthStore(state => state.user?.id);

  const query = useQuery({
    queryKey: ["finledger", userId, "transactions", "recent"],
    queryFn: () => transactionApi.getTransactions({ limit: 5 }),
    enabled: Boolean(userId),
  });

  return (
    <Panel>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h3 className="font-heading text-lg font-bold">
          Recent transactions
        </h3>

        <Link
          to="/dashboard/transactions"
          className="flex items-center gap-1 text-xs font-semibold text-primary"
        >
          View all <ArrowRight size={15} />
        </Link>
      </div>

      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState retry={() => void query.refetch()} />
      ) : !query.data?.transactions.length ? (
        <EmptyState message="Your transactions will appear here." />
      ) : (
        <div className="divide-y divide-border">
          {query.data.transactions.map(transaction => {
            const Icon =
              transaction.type === "DEPOSIT"
                ? ArrowDownLeft
                : transaction.type === "WITHDRAWAL"
                  ? ArrowUpRight
                  : ArrowLeftRight;

            return (
              <div
                key={transaction._id ?? transaction.id}
                className="flex items-center justify-between gap-3 py-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-xl bg-primary/10 p-3 text-primary">
                    <Icon size={19} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold capitalize">
                      {transaction.type.toLowerCase()}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {formatDateTime(transaction.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-sm font-semibold">
                    {formatCurrency(transaction.amount)}
                  </p>

                  <p className="mt-1 text-xs text-primary">
                    Completed
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}