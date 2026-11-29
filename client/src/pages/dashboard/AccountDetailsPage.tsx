import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import {
  useAccount,
  useCloseAccount,
} from "../../hooks/useAccounts";

import { formatCurrency } from "../../utils/currency";
import { getApiErrorMessage } from "../../utils/apiError";

import {
  Panel,
  PageHeading,
  LoadingState,
  ErrorState,
  buttonClass,
} from "../../components/dashboard/DashboardUI";

export function AccountDetailsPage() {
  const { accountId = "" } = useParams();

  const query = useAccount(accountId);
  const close = useCloseAccount();

  if (query.isPending) return <LoadingState />;

  if (query.isError || !query.data) {
    return <ErrorState retry={() => void query.refetch()} />;
  }

  const account = query.data;

  async function handleClose() {
    if (!window.confirm("Close this simulated account?")) {
      return;
    }

    try {
      await close.mutateAsync(accountId);
      toast.success("Account closed");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <>
      <PageHeading
        title="Account details"
        description="View your balance and account information."
      />

      <Panel className="max-w-3xl">
        <p className="text-sm text-muted">Current balance</p>

        <h3 className="mt-2 font-heading text-4xl font-bold">
          {formatCurrency(account.balance)}
        </h3>

        <div className="my-6 space-y-4 border-y border-border py-6 text-sm">
          <p>Account number: {account.accountNumber}</p>
          <p>Account ID: <span className="break-all">{accountId}</span></p>
          <p>Account type: {account.accountType}</p>
          <p>Status: {account.status}</p>
          <p>Currency: {account.currency}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to={`/dashboard/transactions?accountId=${accountId}`}
            className={buttonClass}
          >
            Transaction history
          </Link>

          {account.status === "ACTIVE" && (
            <button
              disabled={account.balance !== 0 || close.isPending}
              onClick={handleClose}
              className="rounded-xl border border-red-500/30 px-5 py-3 text-sm font-semibold text-red-500 disabled:opacity-40"
            >
              Close account
            </button>
          )}
        </div>

        {account.balance !== 0 && (
          <p className="mt-4 text-xs text-muted">
            An account must have zero balance before closing.
          </p>
        )}
      </Panel>
    </>
  );
}