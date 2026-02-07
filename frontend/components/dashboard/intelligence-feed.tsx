"use client";
import { EventCard } from "@/components/shared/event-card";
import { LoadingSkeleton } from "@/components/shared/loading";
import { EmptyState } from "@/components/shared/empty-state";
import type { Event } from "@/lib/types";
import { Newspaper } from "lucide-react";

interface IntelligenceFeedProps {
  events: Event[];
  loading: boolean;
}

export function IntelligenceFeed({ events, loading }: IntelligenceFeedProps) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
          Intelligence Feed
        </h2>
        {/* <span className="text-xs text-muted font-mono">
          {events.length} events
        </span> */}
      </div>

      <div className="space-y-2 max-h-[700px] overflow-y-auto pr-1">
        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : events.length === 0 ? (
          <EmptyState message="No events yet" icon={Newspaper} />
        ) : (
          events
            .slice(0, 40)
            .map((event, i) => (
              <EventCard key={event.id} event={event} index={i} />
            ))
        )}
      </div>
    </div>
  );
}
