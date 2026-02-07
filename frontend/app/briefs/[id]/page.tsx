"use client";
import { useState } from "react";
import { useApiData } from "@/lib/hooks";
import { useParams, useRouter } from "next/navigation";
import { LoadingSkeleton } from "@/components/shared/loading";
import {
  ArrowLeft,
  Brain,
  Crosshair,
  Target,
  Shield,
  ShieldAlert,
  Swords,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  Users,
  Megaphone,
  Rocket,
  CheckCircle,
  AlertTriangle,
  Clock,
  Eye,
  Zap,
  BarChart3,
  Layers,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { motion } from "framer-motion";
import * as api from "@/lib/api";
import type {
  MarketingBrief,
  SWOTEntry,
  PorterForce,
  TargetAudience,
  ActionPriority,
  GTMPhase,
  GTMImplications,
} from "@/lib/types";

export default function BriefDetailPage() {
  const params = useParams();
  const router = useRouter();
  const briefId = params.id as string;

  const { data: brief, loading } = useApiData<MarketingBrief>(
    () => api.getBrief(briefId),
    [briefId],
  );

  if (loading) return <LoadingSkeleton rows={8} />;
  if (!brief) {
    return (
      <div className="text-center py-20">
        <p className="text-muted text-sm">Brief not found.</p>
        <button
          onClick={() => router.push("/briefs")}
          className="mt-4 text-accent text-xs hover:underline"
        >
          Back to Briefs
        </button>
      </div>
    );
  }

  const sa = brief.situation_analysis;
  const so = brief.strategic_objective;
  const sf = brief.strategic_frameworks;
  const swot = sf?.swot_analysis;
  const porter = sf?.porters_five_forces;

  const windowColor =
    sa?.window_of_action === "immediate"
      ? "text-red-400 bg-red-500/10 border-red-500/30"
      : sa?.window_of_action === "near-term"
        ? "text-pink-400 bg-pink-500/10 border-pink-500/30"
        : "text-blue-400 bg-blue-500/10 border-blue-500/30";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back button & header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <button
          onClick={() => router.push("/briefs")}
          className="flex items-center gap-1.5 text-xs text-muted hover:text-accent transition-colors mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Briefs
        </button>

        <div className="glass-card p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Brain className="w-5 h-5 text-accent" />
                <span className="text-[10px] uppercase tracking-wider text-muted font-semibold">
                  Strategic Market Brief
                </span>
                {brief.trigger === "auto" && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-medium">
                    AUTO
                  </span>
                )}
              </div>
              <h1 className="text-lg font-bold text-foreground leading-tight">
                {brief.title}
              </h1>
              {brief.entity_names.length > 0 && (
                <div className="flex gap-1.5 flex-wrap mt-3">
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
            </div>
            <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
              {sa?.window_of_action && (
                <span
                  className={cn(
                    "text-[10px] px-2.5 py-1 rounded-lg border font-semibold uppercase tracking-wider",
                    windowColor,
                  )}
                >
                  {sa.window_of_action}
                </span>
              )}
              <span className="text-[10px] text-muted">
                {formatRelativeTime(brief.created_at)}
              </span>
              {brief.therapeutic_area && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-surface text-muted capitalize">
                  {brief.therapeutic_area}
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* 1. Situation Analysis */}
      {sa && (sa.what_happened || sa.why_it_matters) && (
        <Section icon={Crosshair} title="Situation Analysis" index={0}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <InfoCard
              label="What Happened"
              content={sa.what_happened}
              accent="cyan"
            />
            <InfoCard
              label="Why It Matters"
              content={sa.why_it_matters}
              accent="amber"
            />
            <InfoCard
              label="Window of Action"
              content={sa.window_of_action}
              accent={
                sa.window_of_action === "immediate"
                  ? "red"
                  : sa.window_of_action === "near-term"
                    ? "amber"
                    : "blue"
              }
            />
          </div>
        </Section>
      )}

      {/* 2. Strategic Objective */}
      {so && (so.primary_objective || so.secondary_objective) && (
        <Section icon={Target} title="Strategic Objective" index={1}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <InfoCard
              label="Primary Objective"
              content={so.primary_objective}
              accent="cyan"
            />
            <InfoCard
              label="Secondary Objective"
              content={so.secondary_objective}
              accent="purple"
            />
            <InfoCard
              label="Definition of Success"
              content={so.definition_of_success}
              accent="emerald"
            />
          </div>
        </Section>
      )}

      {/* 3A. SWOT Analysis */}
      {swot &&
        (swot.strengths?.length > 0 ||
          swot.weaknesses?.length > 0 ||
          swot.opportunities?.length > 0 ||
          swot.threats?.length > 0) && (
          <Section icon={BarChart3} title="SWOT Analysis" index={2}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SWOTQuadrant
                title="Strengths"
                icon={ShieldAlert}
                entries={swot.strengths || []}
                color="emerald"
              />
              <SWOTQuadrant
                title="Weaknesses"
                icon={TrendingDown}
                entries={swot.weaknesses || []}
                color="red"
              />
              <SWOTQuadrant
                title="Opportunities"
                icon={TrendingUp}
                entries={swot.opportunities || []}
                color="cyan"
              />
              <SWOTQuadrant
                title="Threats"
                icon={AlertTriangle}
                entries={swot.threats || []}
                color="amber"
              />
            </div>
            {swot.synthesis && (
              <div className="mt-4 p-4 rounded-lg bg-accent/5 border border-accent/20">
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="w-3.5 h-3.5 text-accent" />
                  <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    SWOT Synthesis
                  </span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  {swot.synthesis}
                </p>
              </div>
            )}
          </Section>
        )}

      {/* 3B. Porter's Five Forces */}
      {porter && porter.overall_industry_assessment && (
        <Section icon={Swords} title="Porter's Five Forces" index={3}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <PorterForceCard
              title="New Entrants"
              force={porter.threat_of_new_entrants}
            />
            <PorterForceCard
              title="Buyer Power"
              force={porter.bargaining_power_of_buyers}
            />
            <PorterForceCard
              title="Supplier Power"
              force={porter.bargaining_power_of_suppliers}
            />
            <PorterForceCard
              title="Substitutes"
              force={porter.threat_of_substitutes}
            />
            <PorterForceCard
              title="Rivalry"
              force={porter.competitive_rivalry}
            />
          </div>
          {porter.overall_industry_assessment && (
            <div className="mt-4 p-4 rounded-lg bg-purple-500/5 border border-purple-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                  Industry Assessment
                </span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                {porter.overall_industry_assessment}
              </p>
            </div>
          )}
        </Section>
      )}

      {/* 3C. Integrated Strategic Insights */}
      {sf?.integrated_strategic_insights && (
        <Section
          icon={Lightbulb}
          title="Integrated Strategic Insights"
          index={4}
        >
          <p className="text-xs text-muted leading-relaxed">
            {sf.integrated_strategic_insights}
          </p>
        </Section>
      )}

      {/* 4. Target Audiences */}
      {brief.target_audiences && brief.target_audiences.length > 0 && (
        <Section icon={Users} title="Target Audiences" index={5}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {brief.target_audiences.map((ta, i) => (
              <TargetAudienceCard key={i} audience={ta} />
            ))}
          </div>
        </Section>
      )}

      {/* 5. Messaging Strategy */}
      {brief.messaging_strategy && (
        <Section icon={Megaphone} title="Messaging Strategy" index={6}>
          <p className="text-xs text-muted leading-relaxed">
            {brief.messaging_strategy}
          </p>
        </Section>
      )}

      {/* 6. GTM Implications */}
      {brief.gtm_implications && (
        <Section icon={Rocket} title="Go-To-Market Strategy" index={7}>
          <GTMSection gtm={brief.gtm_implications} />
        </Section>
      )}

      {/* 7. Action Priorities */}
      {brief.action_priorities && brief.action_priorities.length > 0 && (
        <Section icon={CheckCircle} title="Action Priorities" index={8}>
          <div className="space-y-2">
            {brief.action_priorities.map((ap, i) => (
              <ActionPriorityRow key={i} priority={ap} index={i} />
            ))}
          </div>
        </Section>
      )}

      {/* 8. Risk & Uncertainty */}
      {brief.risk_and_uncertainty_assessment && (
        <Section icon={Shield} title="Risk & Uncertainty Assessment" index={9}>
          <p className="text-xs text-muted leading-relaxed">
            {brief.risk_and_uncertainty_assessment}
          </p>
        </Section>
      )}

      {/* Footer metadata */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="glass-card p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-muted"
      >
        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <span className="font-mono">
            {brief.source_event_ids.length} source signals
          </span>
          <span className="capitalize">Horizon: {brief.time_horizon}</span>
          <span className="capitalize">Area: {brief.therapeutic_area}</span>
        </div>
        <span className="font-mono">ID: {brief.id}</span>
      </motion.div>
    </div>
  );
}

/* ─── Utility Components ─── */

function Section({
  icon: Icon,
  title,
  children,
  index,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 * index }}
      className="glass-card p-4 sm:p-5"
    >
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-accent" />
        <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">
          {title}
        </h2>
      </div>
      {children}
    </motion.div>
  );
}

function InfoCard({
  label,
  content,
  accent,
}: {
  label: string;
  content: string;
  accent: string;
}) {
  if (!content) return null;

  const colors: Record<string, string> = {
    cyan: "border-fuchsia-500/20 bg-fuchsia-500/5",
    amber: "border-pink-500/20 bg-pink-500/5",
    red: "border-red-500/20 bg-red-500/5",
    blue: "border-blue-500/20 bg-blue-500/5",
    purple: "border-purple-500/20 bg-purple-500/5",
    emerald: "border-emerald-500/20 bg-emerald-500/5",
  };

  const labelColors: Record<string, string> = {
    cyan: "text-fuchsia-400",
    amber: "text-pink-400",
    red: "text-red-400",
    blue: "text-blue-400",
    purple: "text-purple-400",
    emerald: "text-emerald-400",
  };

  return (
    <div
      className={cn("p-3.5 rounded-lg border", colors[accent] || colors.cyan)}
    >
      <span
        className={cn(
          "text-[10px] font-semibold uppercase tracking-wider block mb-1.5",
          labelColors[accent] || labelColors.cyan,
        )}
      >
        {label}
      </span>
      <p className="text-xs text-foreground/80 leading-relaxed">{content}</p>
    </div>
  );
}

function SWOTQuadrant({
  title,
  icon: Icon,
  entries,
  color,
}: {
  title: string;
  icon: React.ElementType;
  entries: SWOTEntry[];
  color: string;
}) {
  const colors: Record<
    string,
    { bg: string; border: string; text: string; dot: string }
  > = {
    emerald: {
      bg: "bg-emerald-500/5",
      border: "border-emerald-500/20",
      text: "text-emerald-400",
      dot: "bg-emerald-400",
    },
    red: {
      bg: "bg-red-500/5",
      border: "border-red-500/20",
      text: "text-red-400",
      dot: "bg-red-400",
    },
    cyan: {
      bg: "bg-fuchsia-500/5",
      border: "border-fuchsia-500/20",
      text: "text-fuchsia-400",
      dot: "bg-fuchsia-400",
    },
    amber: {
      bg: "bg-pink-500/5",
      border: "border-pink-500/20",
      text: "text-pink-400",
      dot: "bg-pink-400",
    },
  };

  const c = colors[color] || colors.cyan;

  return (
    <div className={cn("p-4 rounded-lg border", c.bg, c.border)}>
      <div className="flex items-center gap-2 mb-3">
        <Icon className={cn("w-3.5 h-3.5", c.text)} />
        <span
          className={cn("text-xs font-bold uppercase tracking-wider", c.text)}
        >
          {title}
        </span>
        <span className="text-[10px] text-muted font-mono">
          ({entries.length})
        </span>
      </div>
      <div className="space-y-3">
        {entries.map((entry, i) => (
          <div key={i} className="space-y-1">
            <div className="flex items-start gap-2">
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full mt-1.5 shrink-0",
                  c.dot,
                )}
              />
              <span className="text-xs font-medium text-foreground">
                {entry.factor}
              </span>
            </div>
            {entry.strategic_relevance && (
              <p className="text-[10px] text-muted pl-3.5 leading-relaxed">
                <span className="font-semibold text-foreground/70">
                  Relevance:
                </span>{" "}
                {entry.strategic_relevance}
              </p>
            )}
            {entry.competitive_implication && (
              <p className="text-[10px] text-muted pl-3.5 leading-relaxed">
                <span className="font-semibold text-foreground/70">
                  Implication:
                </span>{" "}
                {entry.competitive_implication}
              </p>
            )}
            {entry.strategic_response && (
              <p className="text-[10px] text-muted pl-3.5 leading-relaxed">
                <span className="font-semibold text-foreground/70">
                  Response:
                </span>{" "}
                {entry.strategic_response}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function PorterForceCard({
  title,
  force,
}: {
  title: string;
  force: PorterForce;
}) {
  if (!force) return null;

  const intensityColor =
    force.force_intensity === "high"
      ? "text-red-400 bg-red-500/10 border-red-500/30"
      : force.force_intensity === "moderate"
        ? "text-pink-400 bg-pink-500/10 border-pink-500/30"
        : "text-emerald-400 bg-emerald-500/10 border-emerald-500/30";

  return (
    <div className="p-4 rounded-lg border border-border bg-surface/50">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-foreground uppercase tracking-wider">
          {title}
        </span>
        {force.force_intensity && (
          <span
            className={cn(
              "text-[10px] px-2 py-0.5 rounded-full border font-semibold uppercase",
              intensityColor,
            )}
          >
            {force.force_intensity}
          </span>
        )}
      </div>
      {force.core_drivers && force.core_drivers.length > 0 && (
        <div className="space-y-1 mb-3">
          {force.core_drivers.map((driver, i) => (
            <div
              key={i}
              className="flex items-start gap-2 text-[10px] text-muted"
            >
              <span className="w-1 h-1 rounded-full bg-muted mt-1.5 shrink-0" />
              <span>{driver}</span>
            </div>
          ))}
        </div>
      )}
      {force.strategic_implication && (
        <p className="text-[10px] text-muted leading-relaxed mb-2">
          <span className="font-semibold text-foreground/70">Implication:</span>{" "}
          {force.strategic_implication}
        </p>
      )}
      {force.recommended_posture && (
        <p className="text-[10px] text-muted leading-relaxed">
          <span className="font-semibold text-foreground/70">Posture:</span>{" "}
          {force.recommended_posture}
        </p>
      )}
    </div>
  );
}

function TargetAudienceCard({ audience }: { audience: TargetAudience }) {
  const intentColor =
    audience.strategic_intent === "defend"
      ? "text-blue-400 bg-blue-500/10 border-blue-500/30"
      : audience.strategic_intent === "convert"
        ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
        : "text-muted bg-surface border-border";

  return (
    <div className="p-3.5 rounded-lg border border-border bg-surface/50">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-foreground">
          {audience.who}
        </span>
        {audience.strategic_intent && (
          <span
            className={cn(
              "text-[10px] px-2 py-0.5 rounded-full border font-semibold uppercase",
              intentColor,
            )}
          >
            {audience.strategic_intent}
          </span>
        )}
      </div>
      {audience.why_they_matter && (
        <p className="text-[10px] text-muted leading-relaxed">
          {audience.why_they_matter}
        </p>
      )}
    </div>
  );
}

function ActionPriorityRow({
  priority,
  index,
}: {
  priority: ActionPriority;
  index: number;
}) {
  const timeframeColor =
    priority.timeframe === "immediate"
      ? "text-red-400 bg-red-500/10 border-red-500/30"
      : priority.timeframe === "near-term"
        ? "text-pink-400 bg-pink-500/10 border-pink-500/30"
        : "text-blue-400 bg-blue-500/10 border-blue-500/30";

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-surface/50 border border-border">
      <span className="text-accent font-mono text-xs font-bold mt-0.5 shrink-0">
        {index + 1}.
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          {priority.owner && (
            <span className="text-[10px] px-2 py-0.5 rounded bg-accent/10 text-accent font-semibold uppercase">
              {priority.owner}
            </span>
          )}
          {priority.timeframe && (
            <span
              className={cn(
                "text-[10px] px-2 py-0.5 rounded-full border font-medium capitalize",
                timeframeColor,
              )}
            >
              {priority.timeframe}
            </span>
          )}
        </div>
        <p className="text-xs text-foreground/80">{priority.action}</p>
      </div>
    </div>
  );
}

/* ─── GTM Phase-wise Section ─── */

const GTM_TABS = [
  {
    key: "immediate_actions",
    label: "Immediate",
    sublabel: "0-30 days",
    color: "text-red-400 border-red-500",
  },
  {
    key: "short_term_plan",
    label: "Short-Term",
    sublabel: "1-6 months",
    color: "text-pink-400 border-pink-500",
  },
  {
    key: "long_term_plan",
    label: "Long-Term",
    sublabel: "6-18 months",
    color: "text-emerald-400 border-emerald-500",
  },
] as const;

const GTM_FIELDS: {
  key: keyof GTMPhase;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: "market_access", label: "Market Access", icon: Shield },
  { key: "prescriber_strategy", label: "Prescriber Strategy", icon: Users },
  {
    key: "channel_distribution",
    label: "Channel & Distribution",
    icon: Layers,
  },
  {
    key: "competitive_positioning",
    label: "Competitive Positioning",
    icon: Swords,
  },
  { key: "patient_impact", label: "Patient Impact", icon: Target },
];

function GTMSection({ gtm: rawGtm }: { gtm: GTMImplications | string }) {
  const [activeTab, setActiveTab] = useState<string>("immediate_actions");

  // Parse if backend returned a JSON string
  const gtm: GTMImplications =
    typeof rawGtm === "string"
      ? (() => {
          try {
            return JSON.parse(rawGtm) as GTMImplications;
          } catch {
            return {
              immediate_actions: {} as GTMPhase,
              short_term_plan: {} as GTMPhase,
              long_term_plan: {} as GTMPhase,
              overall_gtm_assessment: rawGtm,
            } as GTMImplications;
          }
        })()
      : rawGtm;

  const phases: Record<string, GTMPhase | undefined> = {
    immediate_actions: gtm.immediate_actions,
    short_term_plan: gtm.short_term_plan,
    long_term_plan: gtm.long_term_plan,
  };

  const activePhase = phases[activeTab];

  // Check if any phase has actual content
  const phaseHasContent = (p: GTMPhase | undefined) =>
    p &&
    (p.market_access ||
      p.prescriber_strategy ||
      p.channel_distribution ||
      p.competitive_positioning ||
      p.patient_impact);
  const hasStructuredData =
    phaseHasContent(gtm.immediate_actions) ||
    phaseHasContent(gtm.short_term_plan) ||
    phaseHasContent(gtm.long_term_plan);

  if (!hasStructuredData && gtm.overall_gtm_assessment) {
    return (
      <p className="text-xs text-muted leading-relaxed">
        {gtm.overall_gtm_assessment}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {/* Phase Tabs */}
      <div className="flex gap-2">
        {GTM_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "flex-1 px-3 py-2 rounded-lg border text-center transition-all",
              activeTab === tab.key
                ? `bg-surface border-current ${tab.color}`
                : "border-border text-muted hover:border-foreground/30 hover:text-foreground/70",
            )}
          >
            <div className="text-xs font-semibold">{tab.label}</div>
            <div className="text-[10px] opacity-70">{tab.sublabel}</div>
          </button>
        ))}
      </div>

      {/* Phase Content */}
      {activePhase && (
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-3"
        >
          {GTM_FIELDS.map(({ key, label, icon: FieldIcon }) => {
            const value = activePhase[key];
            if (!value) return null;
            return (
              <div
                key={key}
                className="p-3 rounded-lg bg-surface/50 border border-border"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <FieldIcon className="w-3.5 h-3.5 text-accent" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/70">
                    {label}
                  </span>
                </div>
                <p className="text-xs text-muted leading-relaxed">{value}</p>
              </div>
            );
          })}
        </motion.div>
      )}

      {/* Overall Assessment */}
      {gtm.overall_gtm_assessment && (
        <div className="p-3 rounded-lg bg-accent/5 border border-accent/20">
          <div className="flex items-center gap-2 mb-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-accent" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
              Overall GTM Assessment
            </span>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            {gtm.overall_gtm_assessment}
          </p>
        </div>
      )}
    </div>
  );
}
