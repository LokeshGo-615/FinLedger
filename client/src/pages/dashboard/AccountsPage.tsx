import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Wallet, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import {
  useAccounts,
  useCreateAccount,
} from "../../hooks/useAccounts";

import type { AccountType } from "../../types/account.types";
import { formatCurrency } from "../../utils/currency";
import { getApiErrorMessage } from "../../utils/apiError";

import {
  Panel,
  PageHeading,
  LoadingState,
  ErrorState,
  EmptyState,
  buttonClass,
  inputClass,
} from "../../components/dashboard/DashboardUI";

export function AccountsPage() {
  const query = useAccounts();
  const create = useCreateAccount();

  const [accountType, setAccountType] =
    useState<AccountType>("SAVINGS");

  async function handleCreate() {
    try {
      await create.mutateAsync({ accountType });
      toast.success("Account created successfully");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <>
      <PageHeading
        title="Your accounts"
        description="Manage your simulated banking accounts."
      />

      <Panel className="mb-6">
        <h3 className="mb-4 font-heading font-bold">
          Open a new account
        </h3>

        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Account type"
            value={accountType}
            onChange={event =>
              setAccountType(event.target.value as AccountType)
            }
            className={`${inputClass} sm:max-w-xs`}
          >
            <option value="SAVINGS">Savings account</option>
            <option value="CURRENT">Current account</option>
          </select>

          <button
            disabled={create.isPending}
            onClick={handleCreate}
            className={buttonClass}
          >
            <Plus size={18} />
            {create.isPending ? "Creating..." : "Create account"}
          </button>
        </div>
      </Panel>

      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState retry={() => void query.refetch()} />
      ) : !query.data?.length ? (
        <EmptyState message="Create your first account to get started." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {query.data.map(account => {
            const id = account.id ?? account._id;

            return (
              <Panel key={id}>
                <div className="flex items-center justify-between">
                  <Wallet className="text-primary" />

                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold">
                    {account.status}
                  </span>
                </div>

                <p className="mt-6 text-sm capitalize text-muted">
                  {account.accountType.toLowerCase()} account
                </p>

                <h3 className="mt-2 font-heading text-3xl font-extrabold">
                  {formatCurrency(account.balance)}
                </h3>

                <p className="mt-5 font-mono text-sm text-muted">
                  •••• {account.accountNumber.slice(-4)}
                </p>

                {id && (
                  <Link
                    to={`/dashboard/accounts/${id}`}
                    className="mt-6 flex items-center justify-between border-t border-border pt-4 text-sm font-semibold text-primary"
                  >
                    View account <ArrowRight size={17} />
                  </Link>
                )}
              </Panel>
            );
          })}
        </div>
      )}
    </>
  );
}