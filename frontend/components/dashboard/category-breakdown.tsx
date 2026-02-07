"use client";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { TrendData } from "@/lib/types";
import { CardSkeleton } from "@/components/shared/loading";

const COLORS = ["#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#64748b"];

interface CategoryBreakdownProps {
  data: TrendData | null;
  loading: boolean;
}

export function CategoryBreakdown({ data, loading }: CategoryBreakdownProps) {
  if (loading) return <CardSkeleton />;

  const dist = data?.event_type_distribution || {};
  const chartData = Object.entries(dist).map(([name, value]) => ({ name, value }));

  return (
    <div className="glass-card p-5">
      <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
        By Category
      </h2>
      {chartData.length === 0 ? (
        <div className="flex items-center justify-center h-[200px] text-xs text-muted">
          No data
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <div className="w-[140px] h-[140px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={60}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "#0f172a",
                    border: "1px solid #1e293b",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#e2e8f0",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex-1 space-y-1.5">
            {chartData.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{ background: COLORS[i % COLORS.length] }}
                  />
                  <span className="text-foreground capitalize">{item.name.replace("_", " ")}</span>
                </div>
                <span className="text-muted font-mono">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
