import { Link } from "react-router-dom";

import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Plus,
  ArrowRight,
  Landmark,
} from "lucide-react";

import { useAuthStore } from "../../store/auth.store";
import { useDashboard } from "../../hooks/useAnalytics";
import { formatCurrency } from "../../utils/currency";

import { StatCard } from "../../components/dashboard/StatCard";
import { CashFlowChart } from "../../components/dashboard/CashFlowChart";
import { AccountDistribution } from "../../components/dashboard/AccountDistribution";
import { RecentTransactions } from "../../components/dashboard/RecentTransactions";

import {
  LoadingState,
  ErrorState,
} from "../../components/dashboard/DashboardUI";

export function DashboardPage() {
  const user = useAuthStore(state => state.user);
  const query = useDashboard();

  if (query.isPending) {
    return <LoadingState />;
  }

  if (query.isError || !query.data) {
    return <ErrorState retry={() => void query.refetch()} />;
  }

  const data = query.data;

  return (
    <div className="space-y-7">

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Financial workspace
          </p>

          <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            Welcome back, {user?.fullName?.split(" ")[0]}.
          </h2>

          <p className="mt-2 text-sm text-muted">
            Here's an overview of your finances.
          </p>
        </div>

        <Link
          to="/dashboard/accounts"
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
        >
          <Plus size={18} />
          New account
        </Link>
      </div>

      <div className="relative overflow-hidden rounded-3xl bg-[#193D23] p-7 text-white sm:p-9">
        <div className="absolute -right-20 -top-32 size-80 rounded-full border-[50px] border-white/5" />
        <div className="absolute -bottom-40 right-20 size-80 rounded-full border-[50px] border-white/5" />

        <div className="relative">
          <div className="flex items-center gap-2 text-sm text-white/70">
            <Wallet size={18} />
            Total available balance
          </div>

          <h3 className="mt-5 break-words font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            {formatCurrency(data.totalBalance)}
          </h3>

          <p className="mt-3 text-sm text-white/60">
            Across {data.totalAccounts} accounts · Virtual INR
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/dashboard/transfer?mode=deposit"
              className="flex items-center gap-2 rounded-xl bg-[#9EF494] px-5 py-3 text-sm font-bold text-[#17291B]"
            >
              <Plus size={18} />
              Add demo funds
            </Link>

            <Link
              to="/dashboard/transfer"
              className="flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold"
            >
              Transfer <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Monthly inflow"
          value={formatCurrency(data.inflow)}
          description="Money received this month"
          icon={ArrowDownLeft}
        />

        <StatCard
          title="Monthly outflow"
          value={formatCurrency(data.outflow)}
          description="Money sent this month"
          icon={ArrowUpRight}
        />

        <StatCard
          title="Net cash flow"
          value={formatCurrency(data.netCashFlow)}
          description="Inflow minus outflow"
          icon={ArrowLeftRight}
        />

        <StatCard
          title="Active accounts"
          value={String(data.activeAccounts)}
          description={`${data.totalTransactions} total transactions`}
          icon={Landmark}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <CashFlowChart />
        <AccountDistribution />
      </div>

      <RecentTransactions />
    </div>
  );
}