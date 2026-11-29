import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { useDistribution } from "../../hooks/useAnalytics";
import { formatCurrency } from "../../utils/currency";

import {
  Panel,
  LoadingState,
  ErrorState,
  EmptyState,
} from "./DashboardUI";

const colors = ["var(--primary)", "#D97757"];

export function AccountDistribution() {
  const query = useDistribution();

  const data = query.data ?? [];

  const total = data.reduce(
    (sum, account) => sum + account.totalBalance,
    0
  );

  return (
    <Panel>
      <h3 className="font-heading text-lg font-bold">
        Account distribution
      </h3>

      <p className="mt-1 text-xs text-muted">
        Balance by account type
      </p>

      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState retry={() => void query.refetch()} />
      ) : total === 0 ? (
        <EmptyState message="No account balance yet." />
      ) : (
        <>
          <div className="relative h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="totalBalance"
                  nameKey="accountType"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={3}
                  stroke="none"
                >
                  {data.map((account, index) => (
                    <Cell
                      key={account.accountType}
                      fill={colors[index % colors.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={value => formatCurrency(Number(value))}
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-xs text-muted">Total</p>
              <p className="font-heading text-sm font-bold">
                {formatCurrency(total)}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {data.map((account, index) => (
              <div
                key={account.accountType}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full"
                    style={{
                      background: colors[index % colors.length],
                    }}
                  />

                  <span className="capitalize text-muted">
                    {account.accountType.toLowerCase()}
                  </span>
                </div>

                <span className="font-semibold">
                  {formatCurrency(account.totalBalance)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}