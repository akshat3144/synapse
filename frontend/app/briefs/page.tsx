"use client";
import { useBriefs, useClusters } from "@/lib/hooks";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LoadingSkeleton } from "@/components/shared/loading";
import { EmptyState } from "@/components/shared/empty-state";
import {
  FileText,
  Sparkles,
  Clock,
  Target,
  Megaphone,
  Rocket,
  AlertTriangle,
  Zap,
  Brain,
  ArrowRight,
  Crosshair,
  BarChart3,
  Swords,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { motion } from "framer-motion";
import * as api from "@/lib/api";
import type { MarketingBrief } from "@/lib/types";

export default function BriefsPage() {
  const { data: briefs, loading, refetch } = useBriefs();
  const { data: clusters } = useClusters();
  const router = useRouter();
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
      await api.generateBrief(selectedCluster?.event_ids);
      refetch();
    } catch (e) {
      console.error("Failed to generate brief:", e);
    } finally {
      setGenerating(false);
    }
  }, [refetch, selectedCluster]);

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Brain className="w-5 h-5 text-accent" />
            Strategic Market Briefs
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Executive-grade strategic analysis from clustered market signals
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
                : "bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 cursor-pointer",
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
                : "bg-accent/20 text-accent hover:bg-accent/30 cursor-pointer",
            )}
          >
            <Sparkles
              className={cn("w-3.5 h-3.5", generating && "animate-spin")}
            />
            {generating ? "Generating..." : "Generate Brief"}
          </button>
        </div>
      </div>

      {/* Framework Legend */}
      <div className="glass-card p-3 flex items-center gap-6 text-[10px]">
        <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
          Frameworks
        </span>
        <div className="flex items-center gap-1.5">
          <BarChart3 className="w-3 h-3 text-emerald-400" />
          <span className="text-muted">SWOT</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Swords className="w-3 h-3 text-purple-400" />
          <span className="text-muted">Porter&apos;s 5 Forces</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Crosshair className="w-3 h-3 text-fuchsia-400" />
          <span className="text-muted">Situation Analysis</span>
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
            {clusters.map((cluster) => (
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
              : "No strategic briefs yet. Click 'Agentic Scan' or 'Generate Brief' to create one."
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
              onClick={() => router.push(`/briefs/${brief.id}`)}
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
  onClick,
}: {
  brief: MarketingBrief;
  index: number;
  onClick: () => void;
}) {
  const sa = brief.situation_analysis;
  const swot = brief.strategic_frameworks?.swot_analysis;
  const porter = brief.strategic_frameworks?.porters_five_forces;

  const hasSWOT =
    swot &&
    ((swot.strengths?.length ?? 0) > 0 ||
      (swot.weaknesses?.length ?? 0) > 0 ||
      (swot.opportunities?.length ?? 0) > 0 ||
      (swot.threats?.length ?? 0) > 0);
  const hasPorter = porter && porter.overall_industry_assessment;

  const windowColor =
    sa?.window_of_action === "immediate"
      ? "text-red-400 bg-red-500/10 border-red-500/30"
      : sa?.window_of_action === "near-term"
        ? "text-pink-400 bg-pink-500/10 border-pink-500/30"
        : "text-blue-400 bg-blue-500/10 border-blue-500/30";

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
      className="glass-card overflow-hidden hover:border-accent/30 transition-colors cursor-pointer"
      onClick={onClick}
    >
      <div className="p-4 flex items-center gap-3">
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
            {sa?.what_happened || "Strategic analysis available"}
          </p>

          {/* Framework indicators */}
          <div className="flex items-center gap-3 mt-2">
            {brief.entity_names.length > 0 && (
              <div className="flex gap-1">
                {brief.entity_names.slice(0, 3).map((name) => (
                  <span
                    key={name}
                    className="text-[9px] px-1.5 py-0.5 rounded-full bg-accent/10 text-accent font-medium"
                  >
                    {name}
                  </span>
                ))}
                {brief.entity_names.length > 3 && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-surface text-muted">
                    +{brief.entity_names.length - 3}
                  </span>
                )}
              </div>
            )}
            <div className="flex items-center gap-1.5">
              {hasSWOT && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium">
                  SWOT
                </span>
              )}
              {hasPorter && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 font-medium">
                  PORTER
                </span>
              )}
              {brief.action_priorities?.length > 0 && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-fuchsia-500/10 text-fuchsia-400 font-medium">
                  {brief.action_priorities.length} Actions
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {sa?.window_of_action && (
            <span
              className={cn(
                "text-[10px] px-2 py-0.5 rounded-lg border font-semibold uppercase hidden sm:inline-block",
                windowColor,
              )}
            >
              {sa.window_of_action}
            </span>
          )}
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
          <span className="text-[10px] text-muted">
            {formatRelativeTime(brief.created_at)}
          </span>
          <ArrowRight className="w-4 h-4 text-muted" />
        </div>
      </div>
    </motion.div>
  );
}
