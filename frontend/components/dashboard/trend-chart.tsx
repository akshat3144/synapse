"use client";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { TrendData } from "@/lib/types";
import { CardSkeleton } from "@/components/shared/loading";

interface TrendChartProps {
  data: TrendData | null;
  loading: boolean;
}

export function TrendChart({ data, loading }: TrendChartProps) {
  if (loading) return <CardSkeleton />;

  const chartData = data?.event_volume || [];

  return (
    <div className="glass-card p-5">
      <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
        Event Trend (7d)
      </h2>
      <div className="h-[220px]">
        {chartData.length === 0 ? (
          <div className="flex items-center justify-center h-full text-xs text-muted">
            No trend data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff2d9b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ff2d9b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "#71717a" }}
                axisLine={{ stroke: "#1a1a1a" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#71717a" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "#0a0a0a",
                  border: "1px solid #1a1a1a",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#e4e4e7",
                }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#ff2d9b"
                strokeWidth={2}
                fill="url(#colorCount)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
