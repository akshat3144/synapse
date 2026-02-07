import { cn } from "@/lib/utils";
import { EVENT_TYPE_CONFIG } from "@/lib/constants";
import type { EventType } from "@/lib/types";

export function EventTypeBadge({ type }: { type: EventType }) {
  const config = EVENT_TYPE_CONFIG[type] || { label: type, color: "text-slate-400", bg: "bg-slate-500/20" };
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium", config.color, config.bg)}>
      {config.label}
    </span>
  );
}
