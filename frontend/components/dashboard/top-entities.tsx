"use client";
import type { TrendData } from "@/lib/types";
import { CardSkeleton } from "@/components/shared/loading";
import { TrendingUp } from "lucide-react";

interface TopEntitiesProps {
  data: TrendData | null;
  loading: boolean;
}

export function TopEntities({ data, loading }: TopEntitiesProps) {
  if (loading) return <CardSkeleton />;

  const entities = [
    ...(data?.top_companies || []),
    ...(data?.top_drugs || []),
  ].sort((a, b) => b.count - a.count);

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-4 h-4 text-accent" />
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
          Top Entities
        </h2>
      </div>
      {entities.length === 0 ? (
        <div className="text-xs text-muted py-4 text-center">
          No entity data
        </div>
      ) : (
        <div className="space-y-2">
          {entities.slice(0, 8).map((item, i) => {
            const maxCount = entities[0]?.count || 1;
            const pct = (item.count / maxCount) * 100;
            return (
              <div key={item.name} className="flex items-center gap-3">
                <span className="text-xs text-muted font-mono w-4">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs text-foreground font-medium">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-muted font-mono">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-border overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent/60 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
