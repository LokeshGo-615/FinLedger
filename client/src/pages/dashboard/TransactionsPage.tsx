import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";

import { transactionApi} from "../../api/transaction.api";
import { useAuthStore } from "../../store/auth.store";

import type {
  TransactionType,
  TransactionDirection,
} from "../../types/transaction.types";

import { formatCurrency } from "../../utils/currency";
import { formatDateTime } from "../../utils/date";

import {
  Panel,
  PageHeading,
  LoadingState,
  ErrorState,
  EmptyState,
  inputClass,
  buttonClass,
} from "../../components/dashboard/DashboardUI";

export function TransactionsPage() {
  const userId = useAuthStore(state => state.user?.id);

  const [params] = useSearchParams();
  const accountId = params.get("accountId") || undefined;

  const [type, setType] = useState<TransactionType | "">("");
  const [direction, setDirection] =
    useState<TransactionDirection | "">("");

  const [sort, setSort] = useState<"asc" | "desc">("desc");

  const query = useInfiniteQuery({
    queryKey: [
      "finledger",
      userId,
      "transactions",
      { type, direction, sort, accountId },
    ],

    initialPageParam: undefined as string | undefined,

    queryFn: ({ pageParam }) =>
      transactionApi.getTransactions({
        limit: 20,
        cursor: pageParam,
        type: type || undefined,
        direction: direction || undefined,
        accountId,
        sort,
      }),

    getNextPageParam: lastPage =>
      lastPage.pagination.nextCursor ?? undefined,

    enabled: Boolean(userId),
  });

  const transactions =
    query.data?.pages.flatMap(page => page.transactions) ?? [];

  return (
    <>
      <PageHeading
        title="Transactions"
        description="Track and filter your financial activity."
      />

      <Panel>
        <div className="mb-6 grid gap-3 sm:grid-cols-3">

          <select
            aria-label="Transaction type"
            value={type}
            onChange={event =>
              setType(event.target.value as TransactionType | "")
            }
            className={inputClass}
          >
            <option value="">All transaction types</option>
            <option value="DEPOSIT">Deposits</option>
            <option value="WITHDRAWAL">Withdrawals</option>
            <option value="TRANSFER">Transfers</option>
          </select>

          <select
            aria-label="Transaction direction"
            value={direction}
            onChange={event =>
              setDirection(event.target.value as TransactionDirection | "")
            }
            className={inputClass}
          >
            <option value="">All directions</option>
            <option value="INCOMING">Incoming</option>
            <option value="OUTGOING">Outgoing</option>
          </select>

          <select
            aria-label="Sort order"
            value={sort}
            onChange={event =>
              setSort(event.target.value as "asc" | "desc")
            }
            className={inputClass}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>

        </div>

        {query.isPending ? (
          <LoadingState />
        ) : query.isError && !transactions.length ? (
          <ErrorState retry={() => void query.refetch()} />
        ) : !transactions.length ? (
          <EmptyState message="No matching transactions found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted">
                <tr>
                  <th className="py-4">Transaction</th>
                  <th className="py-4">Date</th>
                  <th className="py-4">Amount</th>
                  <th className="py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {transactions.map(transaction => (
                  <tr key={transaction._id ?? transaction.id}>
                    <td className="py-5 font-medium capitalize">
                      {transaction.type.toLowerCase()}
                    </td>

                    <td className="py-5 text-muted">
                      {formatDateTime(transaction.createdAt)}
                    </td>

                    <td className="py-5 font-semibold">
                      {formatCurrency(transaction.amount)}
                    </td>

                    <td className="py-5">
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">
                        Completed
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {query.isFetchNextPageError && (
          <p className="mt-4 text-sm text-red-500">
            Unable to load more transactions. Try again.
          </p>
        )}

        {query.hasNextPage && (
          <div className="mt-6 text-center">
            <button
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
              className={buttonClass}
            >
              {query.isFetchingNextPage ? "Loading..." : "Load more"}
            </button>
          </div>
        )}
      </Panel>
    </>
  );
}