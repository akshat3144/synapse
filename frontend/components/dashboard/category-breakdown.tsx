"use client";
import { useState, useCallback } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Sector,
} from "recharts";
import type { TrendData } from "@/lib/types";
import { CardSkeleton } from "@/components/shared/loading";

const COLORS = [
  { fill: "#06b6d4", glow: "rgba(6, 182, 212, 0.25)" },
  { fill: "#10b981", glow: "rgba(16, 185, 129, 0.25)" },
  { fill: "#f59e0b", glow: "rgba(245, 158, 11, 0.25)" },
  { fill: "#ef4444", glow: "rgba(239, 68, 68, 0.25)" },
  { fill: "#8b5cf6", glow: "rgba(139, 92, 246, 0.25)" },
  { fill: "#ec4899", glow: "rgba(236, 72, 153, 0.25)" },
  { fill: "#64748b", glow: "rgba(100, 116, 139, 0.25)" },
];

interface CategoryBreakdownProps {
  data: TrendData | null;
  loading: boolean;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const ActiveShape = (props: any) => {
  const {
    cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill,
    payload, percent,
  } = props;
  return (
    <g>
      <text x={cx} y={cy - 8} textAnchor="middle" fill="#e2e8f0" fontSize={16} fontWeight={700}>
        {(percent * 100).toFixed(0)}%
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fill="#94a3b8" fontSize={11} className="capitalize">
        {payload.name.replace(/_/g, " ")}
      </text>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 2}
        outerRadius={outerRadius + 5}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        opacity={1}
      />
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={outerRadius + 8}
        outerRadius={outerRadius + 10}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        opacity={0.5}
      />
    </g>
  );
};
/* eslint-enable @typescript-eslint/no-explicit-any */

export function CategoryBreakdown({ data, loading }: CategoryBreakdownProps) {
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const onEnter = useCallback((_: unknown, index: number) => setActiveIndex(index), []);
  const onLeave = useCallback(() => setActiveIndex(-1), []);

  if (loading) return <CardSkeleton />;

  const dist = data?.event_type_distribution || {};
  const chartData = Object.entries(dist).map(([name, value]) => ({ name, value: value as number }));
  const total = chartData.reduce((s, d) => s + d.value, 0);

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
          By Category
        </h2>
        <span className="text-[10px] text-muted font-mono bg-card px-2 py-0.5 rounded-full border border-border">
          {total} total
        </span>
      </div>
      {chartData.length === 0 ? (
        <div className="flex items-center justify-center h-[200px] text-xs text-muted">
          No data
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <div className="w-[190px] h-[190px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                  activeIndex={activeIndex >= 0 ? activeIndex : undefined}
                  activeShape={ActiveShape}
                  onMouseEnter={onEnter}
                  onMouseLeave={onLeave}
                  animationBegin={0}
                  animationDuration={800}
                >
                  {chartData.map((_, i) => (
                    <Cell
                      key={i}
                      fill={COLORS[i % COLORS.length].fill}
                      opacity={activeIndex === -1 || activeIndex === i ? 1 : 0.35}
                      style={{ transition: "opacity 200ms ease" }}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            {activeIndex === -1 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-bold text-foreground">{total}</span>
                <span className="text-[10px] text-muted uppercase tracking-wider">events</span>
              </div>
            )}
          </div>
          <div className="flex-1 space-y-1">
            {chartData
              .sort((a, b) => b.value - a.value)
              .map((item, i) => {
                const origIndex = chartData.findIndex((d) => d.name === item.name);
                const color = COLORS[origIndex % COLORS.length];
                const pct = total ? ((item.value / total) * 100).toFixed(1) : "0";
                const isActive = activeIndex === origIndex;
                return (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs rounded-md px-2 py-1.5 transition-colors cursor-default"
                    style={{
                      background: isActive ? color.glow : "transparent",
                    }}
                    onMouseEnter={() => setActiveIndex(origIndex)}
                    onMouseLeave={() => setActiveIndex(-1)}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full ring-2 ring-offset-1 ring-offset-transparent"
                        style={{
                          background: color.fill,
                          ringColor: color.fill,
                          boxShadow: isActive ? `0 0 6px ${color.fill}` : "none",
                        }}
                      />
                      <span className="text-foreground capitalize">
                        {item.name.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted font-mono">{item.value}</span>
                      <span className="text-[10px] text-muted/60 font-mono w-10 text-right">
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
