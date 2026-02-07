import { SOURCE_CONFIG } from "@/lib/constants";
import type { SourceType } from "@/lib/types";

export function SourceBadge({ source }: { source: SourceType }) {
  const config = SOURCE_CONFIG[source] || { label: source, color: "text-slate-400" };
  return (
    <span className={`text-xs font-mono ${config.color}`}>
      {config.label}
    </span>
  );
}
