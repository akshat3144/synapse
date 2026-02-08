"""Supabase-backed data store for Synapse.

Drop-in replacement for the original in-memory DataStore.
Every public method keeps the same signature so callers need zero changes.
Falls back to in-memory mode when SUPABASE_URL / SUPABASE_KEY are not set.
"""

from __future__ import annotations

import logging
from typing import List, Optional
from datetime import datetime, date, timedelta, timezone

from supabase import create_client, Client

from config import settings
from models import (
    Event, Alert, AlertRule, TrackedEntity, SourceStatus,
    EventType, SourceType, Sentiment, MarketingBrief, SignalCluster,
    AlertSeverity, Entity, EntityType,
)

logger = logging.getLogger("synapse.store")


def _get_supabase() -> Optional[Client]:
    """Return a Supabase client or None when credentials are missing."""
    if settings.supabase_url and settings.supabase_key:
        return create_client(settings.supabase_url, settings.supabase_key)
    return None


# ---------------------------------------------------------------------------
# Helpers – Pydantic ↔ Supabase row conversion
# ---------------------------------------------------------------------------

def _event_to_row(event: Event) -> dict:
    return {
        "id": event.id,
        "title": event.title,
        "summary": event.summary,
        "event_type": event.event_type.value,
        "source": event.source.value,
        "sentiment": event.sentiment.value,
        "entities": [e.model_dump() for e in event.entities],
        "relevance_score": event.relevance_score,
        "url": event.url,
        "raw_data": event.raw_data,
        "created_at": event.created_at.isoformat(),
    }


def _row_to_event(row: dict) -> Event:
    entities = [Entity(**e) for e in (row.get("entities") or [])]
    return Event(
        id=row["id"],
        title=row["title"],
        summary=row.get("summary", ""),
        event_type=EventType(row["event_type"]),
        source=SourceType(row["source"]),
        sentiment=Sentiment(row.get("sentiment", "neutral")),
        entities=entities,
        relevance_score=row.get("relevance_score", 0.5),
        url=row.get("url", ""),
        raw_data=row.get("raw_data"),
        created_at=datetime.fromisoformat(row["created_at"]),
    )


def _alert_to_row(alert: Alert) -> dict:
    return {
        "id": alert.id,
        "title": alert.title,
        "severity": alert.severity.value,
        "event_id": alert.event_id,
        "dismissed": alert.dismissed,
        "created_at": alert.created_at.isoformat(),
    }


def _row_to_alert(row: dict) -> Alert:
    return Alert(
        id=row["id"],
        title=row["title"],
        severity=AlertSeverity(row.get("severity", "medium")),
        event_id=row.get("event_id"),
        dismissed=row.get("dismissed", False),
        created_at=datetime.fromisoformat(row["created_at"]),
    )


def _rule_to_row(rule: AlertRule) -> dict:
    return {
        "id": rule.id,
        "keyword": rule.keyword,
        "event_types": [et.value for et in rule.event_types],
        "severity_threshold": rule.severity_threshold.value,
        "notify_email": rule.notify_email,
        "notify_inapp": rule.notify_inapp,
        "active": rule.active,
        "created_at": rule.created_at.isoformat(),
    }


def _row_to_rule(row: dict) -> AlertRule:
    return AlertRule(
        id=row["id"],
        keyword=row["keyword"],
        event_types=[EventType(et) for et in (row.get("event_types") or [])],
        severity_threshold=AlertSeverity(row.get("severity_threshold", "medium")),
        notify_email=row.get("notify_email", False),
        notify_inapp=row.get("notify_inapp", True),
        active=row.get("active", True),
        created_at=datetime.fromisoformat(row["created_at"]),
    )


def _entity_to_row(entity: TrackedEntity) -> dict:
    return {
        "id": entity.id,
        "name": entity.name,
        "type": entity.type.value,
        "event_count": entity.event_count,
        "sentiment": entity.sentiment.value,
        "last_mentioned": entity.last_mentioned.isoformat() if entity.last_mentioned else None,
        "created_at": entity.created_at.isoformat(),
    }


def _row_to_entity(row: dict) -> TrackedEntity:
    return TrackedEntity(
        id=row["id"],
        name=row["name"],
        type=EntityType(row["type"]),
        event_count=row.get("event_count", 0),
        sentiment=Sentiment(row.get("sentiment", "neutral")),
        last_mentioned=datetime.fromisoformat(row["last_mentioned"]) if row.get("last_mentioned") else None,
        created_at=datetime.fromisoformat(row["created_at"]),
    )


def _source_to_row(src: SourceStatus) -> dict:
    return {
        "source_type": src.source_type.value,
        "name": src.name,
        "active": src.active,
        "last_fetch": src.last_fetch.isoformat() if src.last_fetch else None,
        "events_fetched": src.events_fetched,
        "status": src.status,
    }


def _row_to_source(row: dict) -> SourceStatus:
    return SourceStatus(
        name=row["name"],
        source_type=SourceType(row["source_type"]),
        active=row.get("active", True),
        last_fetch=datetime.fromisoformat(row["last_fetch"]) if row.get("last_fetch") else None,
        events_fetched=row.get("events_fetched", 0),
        status=row.get("status", "connected"),
    )


def _brief_to_row(brief: MarketingBrief) -> dict:
    return {
        "id": brief.id,
        "title": brief.title,
        "status": brief.status.value,
        "trigger": brief.trigger,
        "cluster_id": brief.cluster_id,
        "source_event_ids": brief.source_event_ids,
        "entity_names": brief.entity_names,
        "situation_analysis": brief.situation_analysis.model_dump(),
        "strategic_objective": brief.strategic_objective.model_dump(),
        "strategic_frameworks": brief.strategic_frameworks.model_dump(),
        "target_audiences": [t.model_dump() for t in brief.target_audiences],
        "messaging_strategy": brief.messaging_strategy,
        "gtm_implications": brief.gtm_implications.model_dump(),
        "action_priorities": [a.model_dump() for a in brief.action_priorities],
        "risk_and_uncertainty_assessment": brief.risk_and_uncertainty_assessment,
        "therapeutic_area": brief.therapeutic_area,
        "time_horizon": brief.time_horizon,
        "confidence_score": brief.confidence_score,
        "created_at": brief.created_at.isoformat(),
    }


def _row_to_brief(row: dict) -> MarketingBrief:
    from models import (
        BriefStatus, SituationAnalysis, StrategicObjective,
        StrategicFrameworks, SWOTAnalysis, SWOTEntry,
        PortersFiveForces, PorterForce,
        TargetAudience, ActionPriority, GTMPhase, GTMImplications,
    )

    sa_raw = row.get("situation_analysis") or {}
    so_raw = row.get("strategic_objective") or {}
    sf_raw = row.get("strategic_frameworks") or {}
    ta_raw = row.get("target_audiences") or []
    ap_raw = row.get("action_priorities") or []

    def _parse_gtm(data):
        if isinstance(data, str):
            try:
                import json as _json
                data = _json.loads(data)
            except (ValueError, TypeError):
                return GTMImplications(overall_gtm_assessment=data)
        if not isinstance(data, dict):
            return GTMImplications()
        def _phase(d):
            return GTMPhase(**d) if isinstance(d, dict) else GTMPhase()
        return GTMImplications(
            immediate_actions=_phase(data.get("immediate_actions")),
            short_term_plan=_phase(data.get("short_term_plan")),
            long_term_plan=_phase(data.get("long_term_plan")),
            overall_gtm_assessment=data.get("overall_gtm_assessment", ""),
        )

    return MarketingBrief(
        id=row["id"],
        title=row["title"],
        status=BriefStatus(row.get("status", "ready")),
        trigger=row.get("trigger", ""),
        cluster_id=row.get("cluster_id"),
        source_event_ids=row.get("source_event_ids") or [],
        entity_names=row.get("entity_names") or [],
        situation_analysis=SituationAnalysis(**sa_raw) if isinstance(sa_raw, dict) else SituationAnalysis(),
        strategic_objective=StrategicObjective(**so_raw) if isinstance(so_raw, dict) else StrategicObjective(),
        strategic_frameworks=StrategicFrameworks(**sf_raw) if isinstance(sf_raw, dict) else StrategicFrameworks(),
        target_audiences=[TargetAudience(**t) if isinstance(t, dict) else TargetAudience() for t in ta_raw],
        messaging_strategy=row.get("messaging_strategy", ""),
        gtm_implications=_parse_gtm(row.get("gtm_implications")),
        action_priorities=[ActionPriority(**a) if isinstance(a, dict) else ActionPriority() for a in ap_raw],
        risk_and_uncertainty_assessment=row.get("risk_and_uncertainty_assessment", ""),
        therapeutic_area=row.get("therapeutic_area", ""),
        time_horizon=row.get("time_horizon", "immediate"),
        confidence_score=row.get("confidence_score", 0.0),
        created_at=datetime.fromisoformat(row["created_at"]),
    )


# ---------------------------------------------------------------------------
# DataStore  — Supabase-backed (same public API as original)
# ---------------------------------------------------------------------------

class DataStore:
    """Supabase-backed store that exposes the same interface as the original
    in-memory DataStore so all callers remain unchanged."""

    def __init__(self):
        self.sb: Optional[Client] = _get_supabase()
        if self.sb:
            logger.info("Supabase store connected (%s)", settings.supabase_url)
        else:
            logger.warning(
                "SUPABASE_URL / SUPABASE_KEY not set — falling back to in-memory store"
            )
            # Lazy-import the original fallback only when needed
            self._fallback = _InMemoryFallback()

    # ------------------------------------------------------------------ helpers
    def _q(self, table: str):
        """Shorthand to start a query on a Supabase table."""
        return self.sb.table(table)

    # ======================================================================
    #  Events
    # ======================================================================

    @property
    def events(self) -> List[Event]:
        """Return ALL events ordered newest-first.
        Used by scheduler, trends, search, health-check, etc.
        """
        if not self.sb:
            return self._fallback.events
        rows = (
            self._q("events")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        ).data
        return [_row_to_event(r) for r in rows]

    def add_event(self, event: Event):
        if not self.sb:
            self._fallback.add_event(event)
            return
        self._q("events").insert(_event_to_row(event)).execute()
        self._check_alert_rules(event)
        self._update_entity_mentions(event)

    def event_title_exists(self, title: str) -> bool:
        """Check if an event with this exact title already exists (case-insensitive)."""
        if not self.sb:
            return any(e.title.lower() == title.lower() for e in self._fallback.events)
        rows = self._q("events").select("id").ilike("title", title).limit(1).execute().data
        return len(rows) > 0

    def event_url_exists(self, url: str) -> bool:
        """Check if an event with this exact URL already exists."""
        if not url:
            return False
        if not self.sb:
            return any(e.url == url for e in self._fallback.events)
        rows = self._q("events").select("id").eq("url", url).limit(1).execute().data
        return len(rows) > 0

    def get_events(self, event_type=None, source=None, sentiment=None, limit=20, offset=0):
        if not self.sb:
            return self._fallback.get_events(event_type, source, sentiment, limit, offset)

        q = self._q("events").select("*").order("created_at", desc=True)
        if event_type:
            q = q.eq("event_type", event_type.value)
        if source:
            q = q.eq("source", source.value)
        if sentiment:
            q = q.eq("sentiment", sentiment.value)
        q = q.range(offset, offset + limit - 1)
        rows = q.execute().data
        return [_row_to_event(r) for r in rows]

    def get_event_by_id(self, event_id: str):
        if not self.sb:
            return self._fallback.get_event_by_id(event_id)
        rows = self._q("events").select("*").eq("id", event_id).execute().data
        return _row_to_event(rows[0]) if rows else None

    # ======================================================================
    #  Alerts
    # ======================================================================

    def add_alert(self, alert: Alert):
        if not self.sb:
            self._fallback.add_alert(alert)
            return
        self._q("alerts").insert(_alert_to_row(alert)).execute()

    def get_alerts(self, include_dismissed=False):
        if not self.sb:
            return self._fallback.get_alerts(include_dismissed)
        q = self._q("alerts").select("*").order("created_at", desc=True)
        if not include_dismissed:
            q = q.eq("dismissed", False)
        return [_row_to_alert(r) for r in q.execute().data]

    def dismiss_alert(self, alert_id: str):
        if not self.sb:
            return self._fallback.dismiss_alert(alert_id)
        res = (
            self._q("alerts")
            .update({"dismissed": True})
            .eq("id", alert_id)
            .execute()
        )
        return len(res.data) > 0

    def add_alert_rule(self, rule: AlertRule):
        if not self.sb:
            self._fallback.add_alert_rule(rule)
            return
        self._q("alert_rules").insert(_rule_to_row(rule)).execute()

    def get_alert_rules(self):
        if not self.sb:
            return self._fallback.get_alert_rules()
        rows = self._q("alert_rules").select("*").order("created_at", desc=True).execute().data
        return [_row_to_rule(r) for r in rows]

    # ======================================================================
    #  Entities
    # ======================================================================

    def add_entity(self, entity: TrackedEntity):
        if not self.sb:
            self._fallback.add_entity(entity)
            return
        self._q("tracked_entities").insert(_entity_to_row(entity)).execute()

    def get_entities(self, entity_type=None):
        if not self.sb:
            return self._fallback.get_entities(entity_type)
        q = self._q("tracked_entities").select("*")
        if entity_type:
            q = q.eq("type", entity_type.value)
        return [_row_to_entity(r) for r in q.execute().data]

    def get_entity_by_id(self, entity_id: str):
        if not self.sb:
            return self._fallback.get_entity_by_id(entity_id)
        rows = self._q("tracked_entities").select("*").eq("id", entity_id).execute().data
        return _row_to_entity(rows[0]) if rows else None

    def get_events_for_entity(self, entity_name: str, limit: int = 50):
        """Return events that mention the given entity name."""
        if not self.sb:
            return self._fallback.get_events_for_entity(entity_name, limit)
        # Supabase: entities is a JSONB column; use cs. filter with JSON string
        import json
        rows = (
            self._q("events")
            .select("*")
            .filter("entities", "cs", json.dumps([{"name": entity_name}]))
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
            .data
        )
        return [_row_to_event(r) for r in rows]

    # ======================================================================
    #  Sources
    # ======================================================================

    def get_sources(self):
        if not self.sb:
            return self._fallback.get_sources()
        rows = self._q("source_status").select("*").execute().data
        return [_row_to_source(r) for r in rows]

    @property
    def sources(self):
        return self.get_sources()

    def update_source(self, source_type: SourceType, **kwargs):
        if not self.sb:
            self._fallback.update_source(source_type, **kwargs)
            return
        # Convert datetime values to ISO strings
        payload = {}
        for k, v in kwargs.items():
            payload[k] = v.isoformat() if isinstance(v, datetime) else v
        self._q("source_status").update(payload).eq("source_type", source_type.value).execute()

    # ======================================================================
    #  Stats
    # ======================================================================

    def get_stats(self):
        if not self.sb:
            return self._fallback.get_stats()

        # Use local time so "past 24h" and trend days align with user's clock
        local_now = datetime.now().astimezone()  # timezone-aware local time
        last_24h = (local_now - timedelta(hours=24)).astimezone(timezone.utc).isoformat()
        today = local_now.date()

        # Events in the past 24 hours (local time)
        today_events = (
            self._q("events")
            .select("id", count="exact")
            .gte("created_at", last_24h)
            .execute()
        )

        # Active alerts
        active_alerts = (
            self._q("alerts")
            .select("id", count="exact")
            .eq("dismissed", False)
            .execute()
        )

        # Active sources
        active_sources = (
            self._q("source_status")
            .select("source_type", count="exact")
            .eq("active", True)
            .execute()
        )

        # 7-day trend (local day boundaries converted to UTC for query)
        trend = []
        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            d_start = datetime.combine(d, datetime.min.time()).astimezone().astimezone(timezone.utc).isoformat()
            d_end = datetime.combine(d + timedelta(days=1), datetime.min.time()).astimezone().astimezone(timezone.utc).isoformat()
            ct = (
                self._q("events")
                .select("id", count="exact")
                .gte("created_at", d_start)
                .lt("created_at", d_end)
                .execute()
            )
            trend.append(ct.count or 0)

        # Unique entities across all events
        all_events_data = (
            self._q("events")
            .select("entities")
            .execute()
        )
        entity_names = set()
        for row in (all_events_data.data or []):
            for ent in (row.get("entities") or []):
                if isinstance(ent, dict) and ent.get("name"):
                    entity_names.add(ent["name"])

        return {
            "events_today": today_events.count or 0,
            "active_alerts": active_alerts.count or 0,
            "sources_monitored": active_sources.count or 0,
            "entity_coverage": len(entity_names),
            "events_trend": trend,
        }

    # ======================================================================
    #  Briefs
    # ======================================================================

    def add_brief(self, brief: MarketingBrief):
        if not self.sb:
            self._fallback.add_brief(brief)
            return
        row = _brief_to_row(brief)
        # Clear cluster_id if the referenced cluster doesn't exist yet
        if row.get("cluster_id"):
            exists = self._q("signal_clusters").select("id").eq("id", row["cluster_id"]).execute().data
            if not exists:
                row["cluster_id"] = None
        self._q("marketing_briefs").insert(row).execute()

    @property
    def briefs(self) -> List[MarketingBrief]:
        """Return ALL briefs ordered newest-first."""
        return self.get_briefs(limit=200)

    def get_briefs(self, limit: int = 20) -> List[MarketingBrief]:
        if not self.sb:
            return self._fallback.get_briefs(limit)
        rows = (
            self._q("marketing_briefs")
            .select("*")
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        ).data
        return [_row_to_brief(r) for r in rows]

    def get_brief_by_id(self, brief_id: str) -> Optional[MarketingBrief]:
        if not self.sb:
            return self._fallback.get_brief_by_id(brief_id)
        rows = self._q("marketing_briefs").select("*").eq("id", brief_id).execute().data
        return _row_to_brief(rows[0]) if rows else None

    # ======================================================================
    #  Clusters
    # ======================================================================

    @property
    def clusters(self) -> List[SignalCluster]:
        if not self.sb:
            return self._fallback.clusters
        rows = self._q("signal_clusters").select("*").order("created_at", desc=True).execute().data
        return [self._row_to_cluster(r) for r in rows]

    def add_cluster(self, cluster: SignalCluster):
        """Persist a signal cluster."""
        if not self.sb:
            self._fallback.clusters.append(cluster)
            return
        self._q("signal_clusters").insert({
            "id": cluster.id,
            "theme": cluster.theme,
            "event_ids": cluster.event_ids,
            "entity_names": cluster.entity_names,
            "signal_count": cluster.signal_count,
            "severity": cluster.severity.value,
            "created_at": cluster.created_at.isoformat(),
        }).execute()

    @staticmethod
    def _row_to_cluster(row: dict) -> SignalCluster:
        return SignalCluster(
            id=row["id"],
            theme=row["theme"],
            event_ids=row.get("event_ids") or [],
            entity_names=row.get("entity_names") or [],
            signal_count=row.get("signal_count", 0),
            severity=AlertSeverity(row.get("severity", "medium")),
            created_at=datetime.fromisoformat(row["created_at"]),
        )

    # ======================================================================
    #  Internal helpers
    # ======================================================================

    def _check_alert_rules(self, event: Event):
        rules = self.get_alert_rules()
        for rule in rules:
            if not rule.active:
                continue
            keyword_match = (
                rule.keyword.lower() in event.title.lower()
                or rule.keyword.lower() in event.summary.lower()
            )
            type_match = not rule.event_types or event.event_type in rule.event_types
            if keyword_match and type_match:
                alert = Alert(
                    title=f"Alert: {event.title}",
                    severity=rule.severity_threshold,
                    event_id=event.id,
                )
                self.add_alert(alert)

    def _update_entity_mentions(self, event: Event):
        if not self.sb:
            return
        for event_entity in event.entities:
            # Try to find a tracked entity with the same name
            rows = (
                self._q("tracked_entities")
                .select("*")
                .ilike("name", event_entity.name)
                .execute()
            ).data
            if rows:
                row = rows[0]
                self._q("tracked_entities").update({
                    "event_count": row["event_count"] + 1,
                    "last_mentioned": event.created_at.isoformat(),
                    "sentiment": event.sentiment.value,
                }).eq("id", row["id"]).execute()
            else:
                # Auto-create tracked entity on first mention
                new_entity = TrackedEntity(
                    name=event_entity.name,
                    type=event_entity.type,
                    event_count=1,
                    sentiment=event.sentiment,
                    last_mentioned=event.created_at,
                )
                try:
                    self._q("tracked_entities").insert(
                        _entity_to_row(new_entity)
                    ).execute()
                except Exception as e:
                    logger.debug(f"Entity '{event_entity.name}' insert skipped: {e}")


# ---------------------------------------------------------------------------
# In-memory fallback (original logic, used when Supabase creds are absent)
# ---------------------------------------------------------------------------

class _InMemoryFallback:
    """The original in-memory store, kept as a zero-dependency fallback."""

    def __init__(self):
        self.events: List[Event] = []
        self.alerts: List[Alert] = []
        self.alert_rules: List[AlertRule] = []
        self.entities: List[TrackedEntity] = []
        self.sources: List[SourceStatus] = []
        self.briefs: List[MarketingBrief] = []
        self.clusters: List[SignalCluster] = []
        self._init_sources()

    def _init_sources(self):
        self.sources = [
            SourceStatus(name="openFDA", source_type=SourceType.FDA),
            SourceStatus(name="NewsAPI", source_type=SourceType.NEWS),
            SourceStatus(name="ClinicalTrials.gov", source_type=SourceType.CLINICAL_TRIALS),
        ]

    def add_event(self, event: Event):
        self.events.insert(0, event)
        self._check_alert_rules(event)
        self._update_entity_mentions(event)

    def get_events(self, event_type=None, source=None, sentiment=None, limit=20, offset=0):
        filtered = self.events
        if event_type:
            filtered = [e for e in filtered if e.event_type == event_type]
        if source:
            filtered = [e for e in filtered if e.source == source]
        if sentiment:
            filtered = [e for e in filtered if e.sentiment == sentiment]
        return filtered[offset:offset + limit]

    def get_event_by_id(self, event_id: str):
        for e in self.events:
            if e.id == event_id:
                return e
        return None

    def add_alert(self, alert: Alert):
        self.alerts.insert(0, alert)

    def get_alerts(self, include_dismissed=False):
        if include_dismissed:
            return self.alerts
        return [a for a in self.alerts if not a.dismissed]

    def dismiss_alert(self, alert_id: str):
        for a in self.alerts:
            if a.id == alert_id:
                a.dismissed = True
                return True
        return False

    def add_alert_rule(self, rule: AlertRule):
        self.alert_rules.append(rule)

    def get_alert_rules(self):
        return self.alert_rules

    def add_entity(self, entity: TrackedEntity):
        self.entities.append(entity)

    def get_entities(self, entity_type=None):
        if entity_type:
            return [e for e in self.entities if e.type == entity_type]
        return self.entities

    def get_entity_by_id(self, entity_id: str):
        for e in self.entities:
            if e.id == entity_id:
                return e
        return None

    def get_events_for_entity(self, entity_name: str, limit: int = 50):
        matched = [
            e for e in self.events
            if any(ent.name.lower() == entity_name.lower() for ent in e.entities)
        ]
        return matched[:limit]

    def get_sources(self):
        return self.sources

    def update_source(self, source_type: SourceType, **kwargs):
        for s in self.sources:
            if s.source_type == source_type:
                for k, v in kwargs.items():
                    setattr(s, k, v)
                return

    def get_stats(self):
        # Use local time so "past 24h" and trend days align with user's clock
        local_now = datetime.now().astimezone()
        cutoff_24h = local_now - timedelta(hours=24)
        today = local_now.date()
        today_events = [e for e in self.events if e.created_at >= cutoff_24h]
        active_alerts = [a for a in self.alerts if not a.dismissed]
        active_sources = [s for s in self.sources if s.active]
        trend = []
        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            d_start = datetime.combine(d, datetime.min.time()).astimezone()
            d_end = datetime.combine(d + timedelta(days=1), datetime.min.time()).astimezone()
            count = len([e for e in self.events if d_start <= e.created_at < d_end])
            trend.append(count)
        entity_names = set()
        for e in self.events:
            for ent in e.entities:
                entity_names.add(ent.name)
        return {
            "events_today": len(today_events),
            "active_alerts": len(active_alerts),
            "sources_monitored": len(active_sources),
            "entity_coverage": len(entity_names),
            "events_trend": trend,
        }

    def add_brief(self, brief: MarketingBrief):
        self.briefs.insert(0, brief)

    def get_briefs(self, limit: int = 20) -> List[MarketingBrief]:
        return self.briefs[:limit]

    def get_brief_by_id(self, brief_id: str) -> Optional[MarketingBrief]:
        for b in self.briefs:
            if b.id == brief_id:
                return b
        return None

    def _check_alert_rules(self, event: Event):
        for rule in self.alert_rules:
            if not rule.active:
                continue
            keyword_match = rule.keyword.lower() in event.title.lower() or rule.keyword.lower() in event.summary.lower()
            type_match = not rule.event_types or event.event_type in rule.event_types
            if keyword_match and type_match:
                alert = Alert(
                    title=f"Alert: {event.title}",
                    severity=rule.severity_threshold,
                    event_id=event.id,
                )
                self.add_alert(alert)

    def _update_entity_mentions(self, event: Event):
        for event_entity in event.entities:
            for tracked in self.entities:
                if tracked.name.lower() == event_entity.name.lower():
                    tracked.event_count += 1
                    tracked.last_mentioned = event.created_at
                    break


# Global singleton — same import signature as before
store = DataStore()
