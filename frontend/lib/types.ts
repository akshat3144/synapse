// Types matching backend Pydantic models
export type EventType =
  | "approval"
  | "recall"
  | "launch"
  | "partnership"
  | "lawsuit"
  | "clinical_trial"
  | "label_change"
  | "news";
export type SourceType =
  | "fda"
  | "news"
  | "clinical_trials";
export type Sentiment = "positive" | "negative" | "neutral";
export type EntityType = "company" | "drug";
export type AlertSeverity = "critical" | "high" | "medium" | "low";

export interface Entity {
  name: string;
  type: EntityType;
}

export interface Event {
  id: string;
  title: string;
  summary: string;
  event_type: EventType;
  source: SourceType;
  sentiment: Sentiment;
  entities: Entity[];
  relevance_score: number;
  url: string;
  raw_data: Record<string, unknown> | null;
  created_at: string;
}

export interface Alert {
  id: string;
  title: string;
  severity: AlertSeverity;
  event_id: string | null;
  dismissed: boolean;
  created_at: string;
}

export interface AlertRule {
  id: string;
  keyword: string;
  event_types: EventType[];
  severity_threshold: AlertSeverity;
  notify_email: boolean;
  notify_inapp: boolean;
  active: boolean;
  created_at: string;
}

export interface TrackedEntity {
  id: string;
  name: string;
  type: EntityType;
  event_count: number;
  sentiment: Sentiment;
  last_mentioned: string | null;
  created_at: string;
}

export interface Stats {
  events_today: number;
  active_alerts: number;
  sources_monitored: number;
  entity_coverage: number;
  events_trend: number[];
}

export interface TrendPoint {
  date: string;
  count: number;
  approvals: number;
  recalls: number;
  launches: number;
  partnerships: number;
  news: number;
}

export interface SentimentPoint {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
}

export interface EntityMention {
  name: string;
  type: string;
  count: number;
}

export interface TrendData {
  event_volume: TrendPoint[];
  sentiment_trend: SentimentPoint[];
  top_companies: EntityMention[];
  top_drugs: EntityMention[];
  event_type_distribution: Record<string, number>;
}

export interface SourceStatus {
  name: string;
  source_type: SourceType;
  active: boolean;
  last_fetch: string | null;
  events_fetched: number;
  status: string;
}

// --- Marketing Briefs (Strategic Framework) ---

export type BriefStatus = "generating" | "ready" | "error";

export interface SWOTEntry {
  factor: string;
  strategic_relevance: string;
  competitive_implication: string;
  strategic_response: string;
}

export interface SWOTAnalysis {
  strengths: SWOTEntry[];
  weaknesses: SWOTEntry[];
  opportunities: SWOTEntry[];
  threats: SWOTEntry[];
  synthesis: string;
}

export interface PorterForce {
  force_intensity: string;
  core_drivers: string[];
  strategic_implication: string;
  recommended_posture: string;
}

export interface PortersFiveForces {
  threat_of_new_entrants: PorterForce;
  bargaining_power_of_buyers: PorterForce;
  bargaining_power_of_suppliers: PorterForce;
  threat_of_substitutes: PorterForce;
  competitive_rivalry: PorterForce;
  overall_industry_assessment: string;
}

export interface StrategicFrameworks {
  swot_analysis: SWOTAnalysis;
  porters_five_forces: PortersFiveForces;
  integrated_strategic_insights: string;
}

export interface SituationAnalysis {
  what_happened: string;
  why_it_matters: string;
  window_of_action: string;
}

export interface StrategicObjective {
  primary_objective: string;
  secondary_objective: string;
  definition_of_success: string;
}

export interface TargetAudience {
  who: string;
  why_they_matter: string;
  strategic_intent: string;
}

export interface ActionPriority {
  owner: string;
  action: string;
  timeframe: string;
}

export interface GTMPhase {
  market_access: string;
  prescriber_strategy: string;
  channel_distribution: string;
  competitive_positioning: string;
  patient_impact: string;
}

export interface GTMImplications {
  immediate_actions: GTMPhase;
  short_term_plan: GTMPhase;
  long_term_plan: GTMPhase;
  overall_gtm_assessment: string;
}

export interface MarketingBrief {
  id: string;
  title: string;
  status: BriefStatus;
  trigger: string;
  cluster_id: string | null;
  source_event_ids: string[];
  entity_names: string[];
  situation_analysis: SituationAnalysis;
  strategic_objective: StrategicObjective;
  strategic_frameworks: StrategicFrameworks;
  target_audiences: TargetAudience[];
  messaging_strategy: string;
  gtm_implications: GTMImplications;
  action_priorities: ActionPriority[];
  risk_and_uncertainty_assessment: string;
  therapeutic_area: string;
  time_horizon: string;
  confidence_score: number;
  created_at: string;
}

export interface SignalCluster {
  id: string;
  theme: string;
  event_ids: string[];
  entity_names: string[];
  signal_count: number;
  severity: AlertSeverity;
  created_at: string;
}

export interface TimelinePoint {
  date: string;
  count: number;
}

export interface RelatedEntity {
  name: string;
  count: number;
}

export interface EntityAnalysis {
  entity: TrackedEntity;
  total_events: number;
  sentiment_breakdown: { positive: number; negative: number; neutral: number };
  event_type_breakdown: Record<string, number>;
  source_breakdown: Record<string, number>;
  timeline: TimelinePoint[];
  related_entities: RelatedEntity[];
  recent_events: Event[];
}
