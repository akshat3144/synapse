import { API_BASE } from "./constants";
import type {
  Event,
  Alert,
  AlertRule,
  TrackedEntity,
  Stats,
  TrendData,
  SourceStatus,
  MarketingBrief,
  SignalCluster,
  EntityAnalysis,
} from "./types";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) throw new Error(`API Error ${res.status}: ${res.statusText}`);
  return res.json();
}

// Events
export async function getEvents(params?: {
  event_type?: string;
  source?: string;
  sentiment?: string;
  limit?: number;
  offset?: number;
}): Promise<Event[]> {
  const sp = new URLSearchParams();
  if (params?.event_type) sp.set("event_type", params.event_type);
  if (params?.source) sp.set("source", params.source);
  if (params?.sentiment) sp.set("sentiment", params.sentiment);
  if (params?.limit) sp.set("limit", String(params.limit));
  if (params?.offset) sp.set("offset", String(params.offset));
  const qs = sp.toString();
  const res = await apiFetch<{ events: Event[] }>(
    `/api/v1/events${qs ? `?${qs}` : ""}`,
  );
  return res.events;
}

export async function getEvent(id: string): Promise<Event> {
  return apiFetch<Event>(`/api/v1/events/${id}`);
}

export async function getStats(): Promise<Stats> {
  return apiFetch<Stats>("/api/v1/events/stats");
}

export async function searchEvents(q: string): Promise<Event[]> {
  const res = await apiFetch<{ results: Event[] }>(
    `/api/v1/search?q=${encodeURIComponent(q)}`,
  );
  return res.results;
}

export async function getTrends(range: string = "7d"): Promise<TrendData> {
  return apiFetch<TrendData>(`/api/v1/trends?range=${range}`);
}

// Alerts
export async function getAlerts(): Promise<Alert[]> {
  const res = await apiFetch<{ alerts: Alert[] }>("/api/v1/alerts");
  return res.alerts;
}

export async function createAlertRule(
  rule: Partial<AlertRule>,
): Promise<AlertRule> {
  return apiFetch<AlertRule>("/api/v1/alerts/rules", {
    method: "POST",
    body: JSON.stringify(rule),
  });
}

export async function dismissAlert(id: string): Promise<void> {
  await apiFetch(`/api/v1/alerts/${id}/dismiss`, { method: "PATCH" });
}

// Entities
export async function getEntities(type?: string): Promise<TrackedEntity[]> {
  const qs = type ? `?type=${type}` : "";
  const res = await apiFetch<{ entities: TrackedEntity[] }>(
    `/api/v1/entities${qs}`,
  );
  return res.entities;
}

export async function addEntity(entity: {
  name: string;
  type: string;
}): Promise<TrackedEntity> {
  const res = await apiFetch<{ entity: TrackedEntity }>("/api/v1/entities", {
    method: "POST",
    body: JSON.stringify(entity),
  });
  return res.entity;
}

export async function getEntity(id: string): Promise<TrackedEntity> {
  return apiFetch<TrackedEntity>(`/api/v1/entities/${id}`);
}

export async function getEntityAnalysis(id: string): Promise<EntityAnalysis> {
  return apiFetch<EntityAnalysis>(`/api/v1/entities/${id}/analysis`);
}

// Sources
export async function getSourceStatus(): Promise<SourceStatus[]> {
  const res = await apiFetch<{ sources: SourceStatus[] }>(
    "/api/v1/sources/status",
  );
  return res.sources;
}

// Briefs
export async function getBriefs(limit: number = 20): Promise<MarketingBrief[]> {
  const res = await apiFetch<{ briefs: MarketingBrief[] }>(
    `/api/v1/briefs?limit=${limit}`,
  );
  return res.briefs;
}

export async function getBrief(id: string): Promise<MarketingBrief> {
  return apiFetch<MarketingBrief>(`/api/v1/briefs/${id}`);
}

export async function generateBrief(
  eventIds?: string[],
  prompt?: string,
): Promise<MarketingBrief> {
  const res = await apiFetch<{ brief: MarketingBrief }>(
    "/api/v1/briefs/generate",
    {
      method: "POST",
      body: JSON.stringify({ event_ids: eventIds || [], prompt: prompt || "" }),
    },
  );
  return res.brief;
}

export async function triggerAgenticScan(): Promise<{
  briefs_generated: number;
  total_briefs: number;
}> {
  return apiFetch("/api/v1/briefs/scan", { method: "POST" });
}

export async function getClusters(): Promise<SignalCluster[]> {
  const res = await apiFetch<{ clusters: SignalCluster[] }>("/api/v1/clusters");
  return res.clusters;
}
