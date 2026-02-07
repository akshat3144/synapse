// Types matching backend Pydantic models
export type EventType =
  | "approval"
  | "recall"
  | "launch"
  | "partnership"
  | "lawsuit"
  | "clinical_trial"
  | "news";
export type SourceType =
  | "fda"
  | "news"
  | "clinical_trials"
  | "sec"
  | "press_release";
export type Sentiment = "positive" | "negative" | "neutral";
export type EntityType = "company" | "drug" | "person" | "indication";
export type AlertSeverity = "critical" | "high" | "medium" | "low";

export interface Event {
  id: string;
  title: string;
  summary: string;
  event_type: EventType;
  source: SourceType;
  sentiment: Sentiment;
  entities: string[];
  relevance_score: number;
  url: string | null;
  raw_data: Record<string, unknown> | null;
  created_at: string;
}

export interface Alert {
  id: string;
  event_id: string;
  rule_id: string;
  severity: AlertSeverity;
  message: string;
  dismissed: boolean;
  created_at: string;
}

export interface AlertRule {
  id: string;
  name: string;
  event_types: EventType[];
  keywords: string[];
  entities: string[];
  min_relevance: number;
  severity: AlertSeverity;
  created_at: string;
}

export interface TrackedEntity {
  id: string;
  name: string;
  entity_type: EntityType;
  aliases: string[];
  mention_count: number;
  last_seen: string | null;
  created_at: string;
}

export interface Stats {
  total_events: number;
  events_today: number;
  events_this_week: number;
  by_type: Record<string, number>;
  by_source: Record<string, number>;
  by_sentiment: Record<string, number>;
  avg_relevance: number;
}

export interface TrendPoint {
  date: string;
  count: number;
}

export interface SentimentPoint {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
}

export interface EntityMention {
  entity: string;
  count: number;
}

export interface TrendData {
  event_counts: TrendPoint[];
  sentiment_trend: SentimentPoint[];
  top_entities: EntityMention[];
}

export interface SourceStatus {
  source: string;
  status: "ok" | "error" | "unknown";
  last_poll: string | null;
  events_collected: number;
  error_message: string | null;
}
