"use client";
import { useMemo } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { TrendData } from "@/lib/types";
import { CardSkeleton } from "@/components/shared/loading";

interface SentimentBarProps {
  data: TrendData | null;
  loading: boolean;
}

const SENTIMENT_CONFIG = {
  positive: { color: "#10b981", bg: "rgba(16, 185, 129, 0.1)", border: "rgba(16, 185, 129, 0.2)", icon: TrendingUp, label: "Positive" },
  neutral: { color: "#71717a", bg: "rgba(113, 113, 122, 0.1)", border: "rgba(113, 113, 122, 0.2)", icon: Minus, label: "Neutral" },
  negative: { color: "#ef4444", bg: "rgba(239, 68, 68, 0.1)", border: "rgba(239, 68, 68, 0.2)", icon: TrendingDown, label: "Negative" },
} as const;

export function SentimentBar({ data, loading }: SentimentBarProps) {
  if (loading) return <CardSkeleton />;

  const { totals, total, dominant } = useMemo(() => {
    const trend = data?.sentiment_trend || [];
    const t = trend.reduce(
      (acc, pt) => ({
        positive: acc.positive + pt.positive,
        neutral: acc.neutral + pt.neutral,
        negative: acc.negative + pt.negative,
      }),
      { positive: 0, neutral: 0, negative: 0 }
    );
    const sum = t.positive + t.neutral + t.negative;
    const dom = t.positive >= t.negative && t.positive >= t.neutral
      ? "positive"
      : t.negative >= t.positive && t.negative >= t.neutral
        ? "negative"
        : "neutral";
    return { totals: t, total: sum, dominant: dom as keyof typeof SENTIMENT_CONFIG };
  }, [data]);

  const pct = (v: number) => (total > 0 ? ((v / total) * 100).toFixed(1) : "0");

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
          Sentiment Breakdown
        </h2>
        <div
          className="flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full"
          style={{
            color: SENTIMENT_CONFIG[dominant].color,
            background: SENTIMENT_CONFIG[dominant].bg,
            border: `1px solid ${SENTIMENT_CONFIG[dominant].border}`,
          }}
        >
          {(() => {
            const Icon = SENTIMENT_CONFIG[dominant].icon;
            return <Icon className="w-2.5 h-2.5" />;
          })()}
          {dominant}
        </div>
      </div>

      {/* Proportional stacked bar */}
      <div className="relative h-3 rounded-full overflow-hidden bg-card border border-border mb-5 flex">
        {total > 0 && (
          <>
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{
                width: `${pct(totals.positive)}%`,
                background: `linear-gradient(90deg, #10b981, #34d399)`,
              }}
            />
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{
                width: `${pct(totals.neutral)}%`,
                background: `linear-gradient(90deg, #52525b, #71717a)`,
              }}
            />
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{
                width: `${pct(totals.negative)}%`,
                background: `linear-gradient(90deg, #ef4444, #f87171)`,
              }}
            />
          </>
        )}
      </div>

      {/* Sentiment cards */}
      <div className="grid grid-cols-3 gap-2">
        {(Object.entries(SENTIMENT_CONFIG) as [keyof typeof SENTIMENT_CONFIG, typeof SENTIMENT_CONFIG[keyof typeof SENTIMENT_CONFIG]][]).map(
          ([key, config]) => {
            const count = totals[key];
            const percentage = pct(count);
            const Icon = config.icon;
            return (
              <div
                key={key}
                className="rounded-lg p-3 text-center transition-all duration-200 hover:scale-[1.03] cursor-default"
                style={{
                  background: config.bg,
                  border: `1px solid ${config.border}`,
                }}
              >
                <Icon
                  className="w-3.5 h-3.5 mx-auto mb-1.5"
                  style={{ color: config.color }}
                />
                <div
                  className="text-lg font-bold tabular-nums"
                  style={{ color: config.color }}
                >
                  {percentage}%
                </div>
                <div className="text-[10px] text-muted mt-0.5 font-medium uppercase tracking-wide">
                  {config.label}
                </div>
                <div className="text-[10px] text-muted/60 font-mono mt-0.5">
                  {count} events
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}
