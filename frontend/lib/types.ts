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
  | "clinical_trials"
  | "sec"
  | "press_release";
export type Sentiment = "positive" | "negative" | "neutral";
export type EntityType = "company" | "drug" | "disease";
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
  avg_response_time: string;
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

// --- Marketing Briefs ---

export type BriefStatus = "generating" | "ready" | "error";

export interface MarketingBrief {
  id: string;
  title: string;
  status: BriefStatus;
  trigger: string;
  cluster_id: string | null;
  source_event_ids: string[];
  entity_names: string[];
  executive_summary: string;
  competitive_landscape: string;
  messaging_recommendations: string;
  gtm_implications: string;
  action_items: string[];
  risk_assessment: string;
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
