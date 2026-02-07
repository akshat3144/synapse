import { cn } from "@/lib/utils";
import { SENTIMENT_CONFIG } from "@/lib/constants";
import type { Sentiment } from "@/lib/types";

export function SentimentBadge({ sentiment }: { sentiment: Sentiment }) {
  const config = SENTIMENT_CONFIG[sentiment] || {
    label: sentiment,
    color: "text-slate-400",
    bg: "bg-slate-500/20",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium",
        config.color,
        config.bg,
      )}
    >
      {config.label}
    </span>
  );
}
