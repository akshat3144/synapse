"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getEntityAnalysis } from "@/lib/api";
import type { EntityAnalysis } from "@/lib/types";
import { formatRelativeTime, cn } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  Pill,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  Activity,
  Users,
  Clock,
  ExternalLink,
} from "lucide-react";
import { EventTypeBadge } from "@/components/shared/event-type-badge";
import { SentimentBadge } from "@/components/shared/sentiment-badge";
import { SourceBadge } from "@/components/shared/source-badge";
import Link from "next/link";

const TYPE_ICONS: Record<string, typeof Building2> = {
  company: Building2,
  drug: Pill,
};

const SENTIMENT_COLORS: Record<string, string> = {
  positive: "bg-emerald-500",
  negative: "bg-red-500",
  neutral: "bg-zinc-500",
};

export default function EntityAnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [analysis, setAnalysis] = useState<EntityAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getEntityAnalysis(id)
      .then((data) => setAnalysis(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-muted">
          <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          Analyzing entity…
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-red-400 text-sm">{error || "Entity not found"}</p>
        <button
          onClick={() => router.back()}
          className="text-sm text-accent hover:underline flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" /> Go back
        </button>
      </div>
    );
  }

  const {
    entity,
    total_events,
    sentiment_breakdown,
    event_type_breakdown,
    source_breakdown,
    timeline,
    related_entities,
    recent_events,
  } = analysis;
  const EntityIcon = TYPE_ICONS[entity.type] || Building2;

  const sentimentTotal =
    sentiment_breakdown.positive +
    sentiment_breakdown.negative +
    sentiment_breakdown.neutral;
  const sentimentPct = (val: number) =>
    sentimentTotal > 0 ? Math.round((val / sentimentTotal) * 100) : 0;

  // Dominant sentiment
  const dominantSentiment = Object.entries(sentiment_breakdown).sort(
    (a, b) => b[1] - a[1],
  )[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-5xl mx-auto space-y-6"
    >
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Entities
      </button>

      {/* Entity header */}
      <div className="glass-card p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="p-3 rounded-xl bg-accent/10 shrink-0 w-fit">
            <EntityIcon className="w-6 h-6 text-accent" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">{entity.name}</h1>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <span className="text-xs text-muted capitalize px-2 py-0.5 rounded-full bg-surface border border-border">
                {entity.type}
              </span>
              {entity.last_mentioned && (
                <span className="text-xs text-muted flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Last seen {formatRelativeTime(entity.last_mentioned)}
                </span>
              )}
            </div>
          </div>
          <div className="sm:text-right">
            <div className="text-2xl font-bold text-foreground font-mono">
              {total_events}
            </div>
            <div className="text-[10px] text-muted uppercase tracking-wider">
              Total Events
            </div>
          </div>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard
          label="Positive"
          value={sentiment_breakdown.positive}
          pct={sentimentPct(sentiment_breakdown.positive)}
          color="text-emerald-400"
          icon={TrendingUp}
        />
        <KpiCard
          label="Negative"
          value={sentiment_breakdown.negative}
          pct={sentimentPct(sentiment_breakdown.negative)}
          color="text-red-400"
          icon={TrendingDown}
        />
        <KpiCard
          label="Neutral"
          value={sentiment_breakdown.neutral}
          pct={sentimentPct(sentiment_breakdown.neutral)}
          color="text-zinc-400"
          icon={Minus}
        />
        <KpiCard
          label="Connections"
          value={related_entities.length}
          color="text-accent"
          icon={Users}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sentiment bar */}
        <div className="glass-card p-5">
          <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            Sentiment Distribution
          </h2>
          {sentimentTotal > 0 ? (
            <>
              <div className="flex rounded-full overflow-hidden h-3 mb-3">
                {sentiment_breakdown.positive > 0 && (
                  <div
                    className="bg-emerald-500 transition-all"
                    style={{
                      width: `${sentimentPct(sentiment_breakdown.positive)}%`,
                    }}
                  />
                )}
                {sentiment_breakdown.neutral > 0 && (
                  <div
                    className="bg-zinc-500 transition-all"
                    style={{
                      width: `${sentimentPct(sentiment_breakdown.neutral)}%`,
                    }}
                  />
                )}
                {sentiment_breakdown.negative > 0 && (
                  <div
                    className="bg-red-500 transition-all"
                    style={{
                      width: `${sentimentPct(sentiment_breakdown.negative)}%`,
                    }}
                  />
                )}
              </div>
              <div className="flex items-center gap-2 sm:gap-4 text-xs text-muted flex-wrap">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />{" "}
                  Positive {sentimentPct(sentiment_breakdown.positive)}%
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-zinc-500" /> Neutral{" "}
                  {sentimentPct(sentiment_breakdown.neutral)}%
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500" /> Negative{" "}
                  {sentimentPct(sentiment_breakdown.negative)}%
                </span>
              </div>
            </>
          ) : (
            <p className="text-xs text-muted">No sentiment data yet</p>
          )}
        </div>

        {/* Event types */}
        <div className="glass-card p-5">
          <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            Event Types
          </h2>
          {Object.keys(event_type_breakdown).length > 0 ? (
            <div className="space-y-2">
              {Object.entries(event_type_breakdown)
                .sort((a, b) => b[1] - a[1])
                .map(([type, count]) => {
                  const pct =
                    total_events > 0
                      ? Math.round((count / total_events) * 100)
                      : 0;
                  return (
                    <div key={type} className="flex items-center gap-2.5">
                      <span className="text-xs text-foreground capitalize w-28 truncate">
                        {type.replace("_", " ")}
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-surface overflow-hidden">
                        <div
                          className="h-full rounded-full bg-accent/60 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-muted font-mono w-10 text-right">
                        {count}
                      </span>
                    </div>
                  );
                })}
            </div>
          ) : (
            <p className="text-xs text-muted">No event type data</p>
          )}
        </div>
      </div>

      {/* Timeline */}
      {timeline.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            Activity Timeline
          </h2>
          <div className="flex items-end gap-1 h-24">
            {timeline.map((point) => {
              const maxCount = Math.max(...timeline.map((p) => p.count));
              const height = maxCount > 0 ? (point.count / maxCount) * 100 : 0;
              return (
                <div
                  key={point.date}
                  className="flex-1 flex flex-col items-center gap-1 group relative"
                >
                  <div
                    className="w-full bg-accent/40 rounded-t hover:bg-accent/70 transition-colors min-h-[2px]"
                    style={{ height: `${Math.max(height, 2)}%` }}
                  />
                  <div className="absolute -top-6 bg-card border border-border text-[9px] text-foreground px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    {point.date}: {point.count}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[9px] text-muted mt-1 font-mono">
            <span>{timeline[0]?.date}</span>
            <span>{timeline[timeline.length - 1]?.date}</span>
          </div>
        </div>
      )}

      {/* Related entities + sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Related entities */}
        <div className="glass-card p-5">
          <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Related Entities
          </h2>
          {related_entities.length > 0 ? (
            <div className="space-y-2">
              {related_entities.map((re) => (
                <div
                  key={re.name}
                  className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0"
                >
                  <span className="text-sm text-foreground">{re.name}</span>
                  <span className="text-xs text-muted font-mono">
                    {re.count} co-occurrences
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">No related entities found</p>
          )}
        </div>

        {/* Sources */}
        <div className="glass-card p-5">
          <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            Source Breakdown
          </h2>
          {Object.keys(source_breakdown).length > 0 ? (
            <div className="space-y-2">
              {Object.entries(source_breakdown)
                .sort((a, b) => b[1] - a[1])
                .map(([src, count]) => {
                  const pct =
                    total_events > 0
                      ? Math.round((count / total_events) * 100)
                      : 0;
                  return (
                    <div key={src} className="flex items-center gap-2.5">
                      <span className="text-xs text-foreground uppercase w-24 truncate">
                        {src.replace("_", " ")}
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-surface overflow-hidden">
                        <div
                          className="h-full rounded-full bg-pink-500/50 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-muted font-mono w-10 text-right">
                        {count}
                      </span>
                    </div>
                  );
                })}
            </div>
          ) : (
            <p className="text-xs text-muted">No source data</p>
          )}
        </div>
      </div>

      {/* Recent events */}
      {recent_events.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="text-xs font-semibold text-muted uppercase tracking-wider mb-4">
            Recent Events
          </h2>
          <div className="space-y-2">
            {recent_events.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="flex items-start gap-3 p-2.5 sm:p-3 rounded-lg bg-surface/50 hover:bg-surface border border-transparent hover:border-border transition-all group"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm text-foreground group-hover:text-accent transition-colors line-clamp-1">
                    {event.title}
                  </h3>
                  <p className="text-xs text-muted line-clamp-1 mt-0.5">
                    {event.summary}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <EventTypeBadge type={event.event_type} />
                    <SentimentBadge sentiment={event.sentiment} />
                    <span className="text-[10px] text-muted">
                      {formatRelativeTime(event.created_at)}
                    </span>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 transition-opacity mt-1 flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function KpiCard({
  label,
  value,
  pct,
  color,
  icon: Icon,
}: {
  label: string;
  value: number;
  pct?: number;
  color: string;
  icon: typeof TrendingUp;
}) {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className={cn("w-4 h-4", color)} />
        <span className="text-[10px] text-muted uppercase tracking-wider">
          {label}
        </span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={cn("text-xl font-bold font-mono", color)}>
          {value}
        </span>
        {pct !== undefined && (
          <span className="text-xs text-muted">{pct}%</span>
        )}
      </div>
    </div>
  );
}
