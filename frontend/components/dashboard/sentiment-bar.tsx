"use client";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { Stats } from "@/lib/types";
import { CardSkeleton } from "@/components/shared/loading";

interface SentimentBarProps {
  stats: Stats | null;
  loading: boolean;
}

export function SentimentBar({ stats, loading }: SentimentBarProps) {
  if (loading) return <CardSkeleton />;

  const bySentiment = stats?.by_sentiment || {};
  const chartData = [
    { name: "Positive", value: bySentiment.positive || 0, fill: "#10b981" },
    { name: "Neutral", value: bySentiment.neutral || 0, fill: "#64748b" },
    { name: "Negative", value: bySentiment.negative || 0, fill: "#ef4444" },
  ];

  return (
    <div className="glass-card p-5">
      <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
        Sentiment Breakdown
      </h2>
      <div className="h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: "#e2e8f0" }} axisLine={false} tickLine={false} width={70} />
            <Tooltip
              contentStyle={{
                background: "#0f172a",
                border: "1px solid #1e293b",
                borderRadius: "8px",
                fontSize: "12px",
                color: "#e2e8f0",
              }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
