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
  ChevronDown,
  ChevronUp,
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
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(
    null,
  );
  const [clustersExpanded, setClustersExpanded] = useState(false);
  const [showAllClusters, setShowAllClusters] = useState(false);

  const INITIAL_CLUSTER_COUNT = 4;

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
      <div className="glass-card p-3 flex flex-wrap items-center gap-3 sm:gap-6 text-[10px]">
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
          <button
            onClick={() => setClustersExpanded((prev) => !prev)}
            className="flex items-center justify-between w-full cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Active Signal Clusters
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-mono">
                {clusters.length}
              </span>
            </div>
            {clustersExpanded ? (
              <ChevronUp className="w-4 h-4 text-muted group-hover:text-foreground transition-colors" />
            ) : (
              <ChevronDown className="w-4 h-4 text-muted group-hover:text-foreground transition-colors" />
            )}
          </button>

          {clustersExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              transition={{ duration: 0.2 }}
              className="mt-3"
            >
              <div className="flex gap-2 flex-wrap">
                {clusters
                  .slice(0, showAllClusters ? undefined : INITIAL_CLUSTER_COUNT)
                  .map((cluster) => (
                    <button
                      key={cluster.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedClusterId((prev) =>
                          prev === cluster.id ? null : cluster.id,
                        );
                      }}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedClusterId(null);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs border border-border bg-surface text-muted hover:bg-surface-hover transition-colors cursor-pointer"
                  >
                    Clear filter
                  </button>
                )}
              </div>
              {clusters.length > INITIAL_CLUSTER_COUNT && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowAllClusters((prev) => !prev);
                  }}
                  className="mt-2 text-[11px] text-purple-400 hover:text-purple-300 transition-colors cursor-pointer flex items-center gap-1"
                >
                  {showAllClusters
                    ? "Show less"
                    : `Show ${clusters.length - INITIAL_CLUSTER_COUNT} more`}
                  {showAllClusters ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
              )}
            </motion.div>
          )}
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
      <div className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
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
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              {brief.entity_names.length > 0 && (
                <div className="flex gap-1 flex-wrap">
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
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap sm:flex-nowrap">
          {sa?.window_of_action && (
            <span
              className={cn(
                "text-[10px] px-2 py-0.5 rounded-lg border font-semibold uppercase",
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
          <ArrowRight className="w-4 h-4 text-muted hidden sm:block" />
        </div>
      </div>
    </motion.div>
  );
}
