"use client";
import { useBriefs, useClusters } from "@/lib/hooks";
import { useState, useCallback } from "react";
import { LoadingSkeleton } from "@/components/shared/loading";
import { EmptyState } from "@/components/shared/empty-state";
import {
  FileText,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Clock,
  Target,
  Shield,
  Megaphone,
  Rocket,
  AlertTriangle,
  CheckCircle,
  Zap,
  Brain,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import * as api from "@/lib/api";
import type { MarketingBrief } from "@/lib/types";

export default function BriefsPage() {
  const { data: briefs, loading, refetch } = useBriefs();
  const { data: clusters } = useClusters();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);

  // Clusters get new random IDs on every API call, so we can't match by
  // cluster_id. Instead, filter briefs whose source_event_ids overlap with
  // the selected cluster's event_ids.
  const selectedCluster = clusters?.find((c) => c.id === selectedClusterId);
  const filteredBriefs = selectedCluster
    ? briefs?.filter((b) => {
        const clusterEventSet = new Set(selectedCluster.event_ids);
        return (
          b.source_event_ids.some((id) => clusterEventSet.has(id)) ||
          b.entity_names.some((name) =>
            selectedCluster.entity_names.includes(name),
          )
        );
      })
    : briefs;

  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    try {
      await api.generateBrief();
      refetch();
    } catch (e) {
      console.error("Failed to generate brief:", e);
    } finally {
      setGenerating(false);
    }
  }, [refetch]);

  const handleScan = useCallback(async () => {
    setScanning(true);
    try {
      const result = await api.triggerAgenticScan();
      if (result.briefs_generated > 0) {
        refetch();
      }
    } catch (e) {
      console.error("Failed to run agentic scan:", e);
    } finally {
      setScanning(false);
    }
  }, [refetch]);

  const toggle = (id: string) =>
    setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Brain className="w-5 h-5 text-accent" />
            Marketing Briefs
          </h1>
          <p className="text-xs text-muted mt-0.5">
            AI-generated actionable briefs from clustered market signals
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleScan}
            disabled={scanning}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5",
              scanning
                ? "bg-surface text-muted cursor-not-allowed"
                : "bg-purple-500/20 text-purple-400 hover:bg-purple-500/30",
            )}
          >
            <Zap className={cn("w-3.5 h-3.5", scanning && "animate-pulse")} />
            {scanning ? "Scanning..." : "Agentic Scan"}
          </button>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5",
              generating
                ? "bg-surface text-muted cursor-not-allowed"
                : "bg-accent/20 text-accent hover:bg-accent/30",
            )}
          >
            <Sparkles
              className={cn("w-3.5 h-3.5", generating && "animate-spin")}
            />
            {generating ? "Generating..." : "Generate Brief"}
          </button>
        </div>
      </div>

      {/* Color Glossary */}
      <div className="glass-card p-3 flex items-center gap-6 text-[10px]">
        <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
          Severity
        </span>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500" />
          <span className="text-muted">Critical</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-orange-500" />
          <span className="text-muted">High</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-yellow-500" />
          <span className="text-muted">Medium</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-slate-400" />
          <span className="text-muted">Low</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-purple-400" />
          <span className="text-muted">Auto-generated</span>
        </div>
      </div>

      {/* Signal Clusters Banner */}
      {clusters && clusters.length > 0 && (
        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
              Active Signal Clusters
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-mono">
              {clusters.length}
            </span>
          </div>
          <div className="flex gap-2 flex-wrap">
            {clusters.slice(0, 5).map((cluster) => (
              <button
                key={cluster.id}
                onClick={() =>
                  setSelectedClusterId((prev) =>
                    prev === cluster.id ? null : cluster.id,
                  )
                }
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer",
                  selectedClusterId === cluster.id
                    ? "ring-2 ring-accent border-accent/50 bg-accent/15 text-accent"
                    : cluster.severity === "critical"
                      ? "border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                      : cluster.severity === "high"
                        ? "border-orange-500/30 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20"
                        : "border-border bg-surface text-muted hover:bg-surface-hover",
                )}
              >
                <span className="font-medium">{cluster.theme}</span>
                <span className="ml-2 font-mono text-[10px] opacity-70">
                  {cluster.signal_count} signals
                </span>
              </button>
            ))}
            {selectedClusterId && (
              <button
                onClick={() => setSelectedClusterId(null)}
                className="px-3 py-1.5 rounded-lg text-xs border border-border bg-surface text-muted hover:bg-surface-hover transition-colors cursor-pointer"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>
      )}

      {/* Briefs List */}
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : !filteredBriefs || filteredBriefs.length === 0 ? (
        <EmptyState
          message={
            selectedClusterId
              ? "No briefs match the selected cluster."
              : "No marketing briefs yet. Click 'Agentic Scan' or 'Generate Brief' to create one."
          }
          icon={FileText}
        />
      ) : (
        <div className="space-y-3">
          {filteredBriefs.map((brief, i) => (
            <BriefCard
              key={brief.id}
              brief={brief}
              index={i}
              expanded={expandedId === brief.id}
              onToggle={() => toggle(brief.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BriefCard({
  brief,
  index,
  expanded,
  onToggle,
}: {
  brief: MarketingBrief;
  index: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const confidenceColor =
    brief.confidence_score >= 0.8
      ? "text-emerald-400"
      : brief.confidence_score >= 0.6
        ? "text-amber-400"
        : "text-red-400";

  const horizonIcon =
    brief.time_horizon === "immediate"
      ? AlertTriangle
      : brief.time_horizon === "long-term"
        ? Clock
        : Target;
  const HorizonIcon = horizonIcon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="glass-card overflow-hidden"
    >
      {/* Collapsed header */}
      <button
        onClick={onToggle}
        className="w-full p-4 flex items-center gap-3 text-left hover:bg-surface-hover transition-colors"
      >
        <div className="p-2 rounded-lg bg-accent/10 shrink-0">
          <FileText className="w-4 h-4 text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h3 className="text-sm font-medium text-foreground truncate">
              {brief.title}
            </h3>
            {brief.trigger === "auto" && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-medium shrink-0">
                AUTO
              </span>
            )}
          </div>
          <p className="text-xs text-muted line-clamp-1">
            {brief.executive_summary}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {brief.therapeutic_area && (
            <span className="text-[10px] px-2 py-0.5 rounded bg-surface text-muted capitalize hidden sm:inline">
              {brief.therapeutic_area}
            </span>
          )}
          <div className="flex items-center gap-1">
            <HorizonIcon className="w-3 h-3 text-muted" />
            <span className="text-[10px] text-muted capitalize">
              {brief.time_horizon}
            </span>
          </div>
          <span className={cn("text-xs font-mono", confidenceColor)}>
            {(brief.confidence_score * 100).toFixed(0)}%
          </span>
          <span className="text-[10px] text-muted">
            {formatRelativeTime(brief.created_at)}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-muted" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted" />
          )}
        </div>
      </button>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">
              {/* Entity tags */}
              {brief.entity_names.length > 0 && (
                <div className="flex gap-1.5 flex-wrap">
                  {brief.entity_names.map((name) => (
                    <span
                      key={name}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-accent/10 text-accent font-medium"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              )}

              {/* Executive Summary */}
              <BriefSection
                icon={Sparkles}
                title="Executive Summary"
                content={brief.executive_summary}
                accent
              />

              {/* Competitive Landscape */}
              <BriefSection
                icon={Target}
                title="Competitive Landscape"
                content={brief.competitive_landscape}
              />

              {/* Messaging Recommendations */}
              <BriefSection
                icon={Megaphone}
                title="Messaging Recommendations"
                content={brief.messaging_recommendations}
              />

              {/* GTM Implications */}
              <BriefSection
                icon={Rocket}
                title="Go-To-Market Implications"
                content={brief.gtm_implications}
              />

              {/* Action items */}
              {brief.action_items.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                      Action Items
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {brief.action_items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 text-xs text-muted"
                      >
                        <span className="text-accent font-mono mt-0.5 shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Risk Assessment */}
              <BriefSection
                icon={Shield}
                title="Risk Assessment"
                content={brief.risk_assessment}
              />

              {/* Footer metadata */}
              <div className="flex items-center gap-4 pt-2 border-t border-border text-[10px] text-muted">
                <span className="font-mono">
                  {brief.source_event_ids.length} source signals
                </span>
                <span className="capitalize">
                  Horizon: {brief.time_horizon}
                </span>
                <span className="capitalize">
                  Area: {brief.therapeutic_area}
                </span>
                <span className={cn("font-mono", confidenceColor)}>
                  Confidence: {(brief.confidence_score * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function BriefSection({
  icon: Icon,
  title,
  content,
  accent,
}: {
  icon: React.ElementType;
  title: string;
  content: string;
  accent?: boolean;
}) {
  if (!content) return null;
  return (
    <div>
      <div className="flex items-center gap-2 mb-1.5">
        <Icon
          className={cn("w-3.5 h-3.5", accent ? "text-accent" : "text-muted")}
        />
        <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
          {title}
        </span>
      </div>
      <p className="text-xs text-muted leading-relaxed pl-5.5">{content}</p>
    </div>
  );
}
