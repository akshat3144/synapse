"use client";
import { formatRelativeTime, truncate } from "@/lib/utils";
import { EventTypeBadge } from "./event-type-badge";
import { SentimentBadge } from "./sentiment-badge";
import { SourceBadge } from "./source-badge";
import type { Event } from "@/lib/types";
import { ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

interface EventCardProps {
  event: Event;
  index?: number;
  compact?: boolean;
}

export function EventCard({
  event,
  index = 0,
  compact = false,
}: EventCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      className="glass-card p-4 hover:glow-cyan transition-all group cursor-pointer"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <EventTypeBadge type={event.event_type} />
            <SentimentBadge sentiment={event.sentiment} />
            <SourceBadge source={event.source} />
            <span className="text-xs text-muted ml-auto shrink-0">
              {formatRelativeTime(event.created_at)}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-sm font-medium text-foreground leading-snug mb-1">
            {compact ? truncate(event.title, 80) : event.title}
          </h3>

          {/* Summary */}
          {!compact && (
            <p className="text-xs text-muted leading-relaxed mb-2">
              {truncate(event.summary, 200)}
            </p>
          )}

          {/* Entities + relevance */}
          <div className="flex items-center gap-2 flex-wrap">
            {event.entities.slice(0, 3).map((e, idx) => (
              <span
                key={`${e.name}-${idx}`}
                className="text-[10px] px-1.5 py-0.5 rounded bg-accent/10 text-accent font-medium"
              >
                {e.name}
              </span>
            ))}
            {event.entities.length > 3 && (
              <span className="text-[10px] text-muted">
                +{event.entities.length - 3}
              </span>
            )}
            <span className="ml-auto text-[10px] text-muted font-mono">
              REL {(event.relevance_score * 100).toFixed(0)}%
            </span>
          </div>
        </div>

        {/* External link */}
        {event.url && (
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg hover:bg-surface-hover text-muted hover:text-accent transition-colors opacity-0 group-hover:opacity-100"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </motion.div>
  );
}
