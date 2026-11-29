import { useState } from "react";
import type { FormEvent } from "react";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { Download, FileText } from "lucide-react";
import { toast } from "sonner";

import { statementApi } from "../../api/statement.api";
import { useAccounts } from "../../hooks/useAccounts";
import { useAuthStore } from "../../store/auth.store";

import { formatDate } from "../../utils/date";
import { getApiErrorMessage } from "../../utils/apiError";

import {
  Panel,
  PageHeading,
  LoadingState,
  ErrorState,
  EmptyState,
  inputClass,
  buttonClass,
} from "../../components/dashboard/DashboardUI";

export function StatementsPage() {
  const userId = useAuthStore(state => state.user?.id);
  const client = useQueryClient();

  const accounts = useAccounts();

  const [accountId, setAccountId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const queryKey = ["finledger", userId, "statements"];

  const query = useQuery({
    queryKey,
    queryFn: () => statementApi.getStatements(),
    enabled: Boolean(userId),

    refetchInterval: query =>
      query.state.data?.some(
        statement =>
          statement.status === "PENDING" ||
          statement.status === "PROCESSING"
      )
        ? 3000
        : false,
  });

  const create = useMutation({
    mutationFn: statementApi.createStatement,

    onSuccess: () => {
      toast.success("Statement generation requested");
      void client.invalidateQueries({ queryKey });
    },

    onError: error => toast.error(getApiErrorMessage(error)),
  });

  const download = useMutation({
    mutationFn: statementApi.downloadStatement,
    onError: error => toast.error(getApiErrorMessage(error)),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!accountId || !fromDate || !toDate) {
      toast.error("Complete all fields");
      return;
    }

    const from = new Date(`${fromDate}T00:00:00`);
    const end = new Date(`${toDate}T23:59:59.999`);

    const to = new Date(
      Math.min(end.getTime(), Date.now())
    );

    if (
      !Number.isFinite(from.getTime()) ||
      !Number.isFinite(to.getTime()) ||
      from >= to
    ) {
      toast.error("Invalid date range");
      return;
    }

    if (to.getTime() - from.getTime() > 90 * 86400000) {
      toast.error("Maximum statement range is 90 days");
      return;
    }

    create.mutate({
      accountId,
      fromDate: from.toISOString(),
      toDate: to.toISOString(),
    });
  }

  const today = new Date();

  const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return (
    <>
      <PageHeading
        title="Account statements"
        description="Generate and download PDF reports."
      />

      <Panel className="mb-6">
        <h3 className="mb-5 font-heading text-lg font-bold">
          Generate statement
        </h3>

        {accounts.isPending ? (
          <LoadingState />
        ) : accounts.isError ? (
          <ErrorState retry={() => void accounts.refetch()} />
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-3">

            <label className="space-y-2">
              <span className="text-sm font-medium">Account</span>

              <select
                required
                value={accountId}
                onChange={event => setAccountId(event.target.value)}
                className={inputClass}
              >
                <option value="">Select account</option>

                {accounts.data?.map(account => (
                  <option
                    key={account.id ?? account._id}
                    value={account.id ?? account._id}
                  >
                    {account.accountType} · {account.accountNumber.slice(-4)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">From date</span>

              <input
                required
                type="date"
                max={localToday}
                value={fromDate}
                onChange={event => setFromDate(event.target.value)}
                className={inputClass}
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">To date</span>

              <input
                required
                type="date"
                min={fromDate || undefined}
                max={localToday}
                value={toDate}
                onChange={event => setToDate(event.target.value)}
                className={inputClass}
              />
            </label>

            <div className="md:col-span-3">
              <button
                disabled={create.isPending}
                className={buttonClass}
              >
                <FileText size={18} />
                {create.isPending ? "Requesting..." : "Generate PDF"}
              </button>
            </div>
          </form>
        )}
      </Panel>

      <Panel>
        <h3 className="mb-5 font-heading text-lg font-bold">
          Generated statements
        </h3>

        {query.isPending ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState retry={() => void query.refetch()} />
        ) : !query.data?.length ? (
          <EmptyState message="No statements generated yet." />
        ) : (
          <div className="divide-y divide-border">
            {query.data.map(statement => {
              const id = statement.id ?? statement._id;

              return (
                <div
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="text-primary" />

                    <div>
                      <p className="text-sm font-semibold">
                        Account statement
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        {formatDate(statement.fromDate)}
                        {" — "}
                        {formatDate(statement.toDate)}
                      </p>

                      <p className="mt-2 text-xs font-medium text-primary">
                        {statement.status}
                      </p>

                      {statement.status === "FAILED" && (
                        <p className="mt-1 text-xs text-red-500">
                          {statement.error || "Generation failed"}
                        </p>
                      )}
                    </div>
                  </div>

                  {statement.status === "COMPLETED" && id && (
                    <button
                      disabled={download.isPending}
                      onClick={() => download.mutate(id)}
                      className={buttonClass}
                    >
                      <Download size={17} />
                      Download
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </>
  );
}