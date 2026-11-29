import { useState } from "react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { useCashFlow } from "../../hooks/useAnalytics";
import { formatCurrency } from "../../utils/currency";
import { formatMonth } from "../../utils/date";

import {
  Panel,
  LoadingState,
  ErrorState,
} from "./DashboardUI";

export function CashFlowChart() {
  const [months, setMonths] = useState(6);

  const query = useCashFlow(months);

  return (
    <Panel>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-lg font-bold">
            Cash flow
          </h3>

          <p className="mt-1 text-xs text-muted">
            External inflow and outflow
          </p>
        </div>

        <select
          aria-label="Cash flow period"
          value={months}
          onChange={event => setMonths(Number(event.target.value))}
          className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
        >
          <option value={3}>Last 3 months</option>
          <option value={6}>Last 6 months</option>
          <option value={12}>Last 12 months</option>
        </select>
      </div>

      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState retry={() => void query.refetch()} />
      ) : (
        <div className="h-[300px] min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={query.data}>
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="4 4"
              />

              <XAxis
                dataKey="month"
                tickFormatter={formatMonth}
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                tickFormatter={value =>
                  `₹${Number(value) / 100}`
                }
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={85}
              />

              <Tooltip
                formatter={value => formatCurrency(Number(value))}
                labelFormatter={value => formatMonth(String(value))}
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  color: "var(--foreground)",
                }}
                labelStyle={{ color: "var(--foreground)" }}
              />

              <Legend />

              <Bar
                dataKey="inflow"
                name="Inflow"
                fill="var(--primary)"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
              />

              <Bar
                dataKey="outflow"
                name="Outflow"
                fill="#D97757"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}