"""Brief Generator — Agentic system that clusters signals and generates marketing briefs via Groq LLM."""

import logging
import json
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from collections import Counter, defaultdict

from groq import AsyncGroq
from config import settings
from models import (
    Event, MarketingBrief, BriefStatus, SignalCluster,
    AlertSeverity, EventType, Sentiment
)
from store import store

logger = logging.getLogger("synapse.briefs")

client: Optional[AsyncGroq] = None


def _get_client() -> Optional[AsyncGroq]:
    global client
    if client is None and settings.groq_api_key:
        client = AsyncGroq(api_key=settings.groq_api_key)
    return client


# ---------------------------------------------------------------------------
# 1) SIGNAL CLUSTERING — detect clusters of related events
# ---------------------------------------------------------------------------

def detect_signal_clusters(hours: int = 24, min_signals: int = 2) -> List[SignalCluster]:
    """Detect clusters of related signals from recent events.

    This is the 'listening' part of the agentic system —
    it groups related events by entity overlap and theme.
    """
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    recent = [e for e in store.events if e.created_at >= cutoff]

    if len(recent) < min_signals:
        return []

    # Group events by entity name
    entity_events: dict[str, list[Event]] = defaultdict(list)
    for event in recent:
        for ent in event.entities:
            entity_events[ent.name].append(event)

    clusters: List[SignalCluster] = []

    for entity_name, events in entity_events.items():
        if len(events) < min_signals:
            continue

        # Check if these events span multiple signal types (stronger cluster)
        event_types = set(e.event_type for e in events)
        entity_names = list(set(
            ent.name for ev in events for ent in ev.entities
        ))

        # Determine severity based on event types & count
        severity = AlertSeverity.LOW
        if len(events) >= 5:
            severity = AlertSeverity.CRITICAL
        elif len(events) >= 3:
            severity = AlertSeverity.HIGH
        elif any(t in event_types for t in [EventType.RECALL, EventType.LAWSUIT]):
            severity = AlertSeverity.HIGH
        elif len(event_types) >= 2:
            severity = AlertSeverity.MEDIUM

        # Build theme description
        type_labels = ", ".join(sorted(t.value for t in event_types))
        theme = f"{entity_name}: {len(events)} signals ({type_labels})"

        cluster = SignalCluster(
            theme=theme,
            event_ids=[e.id for e in events],
            entity_names=entity_names,
            signal_count=len(events),
            severity=severity,
        )
        clusters.append(cluster)

    # Sort by signal count descending
    clusters.sort(key=lambda c: c.signal_count, reverse=True)
    return clusters


# ---------------------------------------------------------------------------
# 2) BRIEF GENERATION — LLM-powered marketing brief from clustered signals
# ---------------------------------------------------------------------------

BRIEF_SYSTEM_PROMPT = """You are Synapse, an elite AI marketing strategist for pharmaceutical companies with deep expertise in competitive intelligence, brand strategy, and commercial operations.

Your mission: Transform raw market signals into actionable marketing briefs that drive immediate strategic decisions.

ANALYSIS FRAMEWORK:
1. Connect the dots — synthesize multiple signals into a coherent narrative
2. Think competitively — always analyze through the lens of market positioning
3. Be specific — avoid generic advice; provide concrete, implementable actions
4. Quantify impact — assess magnitude and urgency of the opportunity or threat
5. Prioritize ruthlessly — focus on what matters most to revenue and market share

BRIEF QUALITY CRITERIA:
- Executive Summary: Must answer "What happened?", "Why does it matter?", and "What's at stake?"
- Competitive Landscape: Identify winners/losers, shifting dynamics, and white space opportunities
- Messaging: Provide specific claim language, objection handlers, and proof points for sales teams
- GTM Implications: Name concrete changes to targeting criteria, channel mix, or launch timing
- Action Items: Be directive and time-bound; assign to functional owners (e.g., "Medical Affairs should...")
- Risk Assessment: Identify blind spots, monitoring triggers, and contingency planning needs

RESPOND ONLY in valid JSON with this EXACT structure:

{
  "title": "Brief title — concise, action-oriented, mentions key entity/therapeutic area (max 80 chars)",
  "executive_summary": "2-4 sentences for C-suite: What changed? Why it matters commercially? What's the business impact? Use specific numbers/entities.",
  "competitive_landscape": "Detailed competitive analysis (150-250 words): How does this shift market dynamics? Who gains/loses share? What's the new competitive positioning? Identify strategic opportunities or threats. Be specific about brand differentiation implications.",
  "messaging_recommendations": "Concrete messaging guidance (150-200 words): Exact claims to emphasize, objection handlers for physician concerns, proof points to leverage, messages to retire/de-emphasize. Frame as if briefing a sales team. Use quotation marks for specific language.",
  "gtm_implications": "Go-to-market strategy changes (100-150 words): Targeting shifts (which HCP segments to prioritize/deprioritize), positioning adjustments, channel strategy changes (e.g., digital vs field), promotional timing, budget reallocation recommendations.",
  "action_items": ["Array of 4-6 specific, time-bound actions. Format: '[Owner]: [Action verb] [specific task] by [timeframe]'. Example: 'Brand Team: Update core visual aid with comparative efficacy data by end of week'"],
  "risk_assessment": "Key risks and monitoring plan (75-125 words): What could go wrong? What are we not seeing? Leading indicators to track? Contingency planning needs?",
  "therapeutic_area": "Primary therapeutic area (use standard categories: oncology, immunology, cardiology, diabetes, CNS, rare disease, etc.)",
  "time_horizon": "immediate (act today), short-term (act this week), or long-term (strategic/monitoring)",
  "confidence_score": 0.85 (float 0-1: >0.8=high confidence, strong signal clarity; 0.6-0.8=moderate, some ambiguity; <0.6=low, speculative/incomplete data)
}

CRITICAL: Output ONLY valid JSON. No markdown, no explanations, no preamble. Ensure all fields are present and properly escaped."""


async def generate_brief_from_cluster(cluster: SignalCluster) -> MarketingBrief:
    """Generate a marketing brief from a signal cluster using LLM."""
    # Gather the actual event content
    events = [store.get_event_by_id(eid) for eid in cluster.event_ids]
    events = [e for e in events if e is not None]

    if not events:
        return MarketingBrief(
            title=f"Brief: {cluster.theme}",
            status=BriefStatus.ERROR,
            trigger="auto",
            cluster_id=cluster.id,
            executive_summary="No events found for this cluster.",
        )

    # Build event digest for the LLM
    event_digest = "\n\n".join([
        f"[{e.event_type.value.upper()}] {e.title}\n"
        f"Sentiment: {e.sentiment.value} | Source: {e.source.value} | Relevance: {e.relevance_score:.0%}\n"
        f"Summary: {e.summary}\n"
        f"Entities: {', '.join(ent.name + ' (' + ent.type.value + ')' for ent in e.entities)}"
        for e in events
    ])

    user_prompt = f"""Analyze these {len(events)} related pharma market signals about {', '.join(cluster.entity_names)} and generate a marketing brief:

--- SIGNALS ---
{event_digest}
--- END SIGNALS ---

Generate a comprehensive marketing brief that a pharma brand manager can immediately act upon.
Focus on: messaging to physicians, competitive positioning changes, and Go-To-Market adjustments."""

    ai = _get_client()
    if not ai:
        # Fallback: generate a structured brief without LLM
        return _generate_fallback_brief(cluster, events)

    try:
        response = await ai.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": BRIEF_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            response_format={"type": "json_object"},
            temperature=0.4,
            max_tokens=1500,
        )

        result = json.loads(response.choices[0].message.content)

        brief = MarketingBrief(
            title=result.get("title", f"Brief: {cluster.theme}"),
            status=BriefStatus.READY,
            trigger="auto",
            cluster_id=cluster.id,
            source_event_ids=cluster.event_ids,
            entity_names=cluster.entity_names,
            executive_summary=result.get("executive_summary", ""),
            competitive_landscape=result.get("competitive_landscape", ""),
            messaging_recommendations=result.get("messaging_recommendations", ""),
            gtm_implications=result.get("gtm_implications", ""),
            action_items=result.get("action_items", []),
            risk_assessment=result.get("risk_assessment", ""),
            therapeutic_area=result.get("therapeutic_area", ""),
            time_horizon=result.get("time_horizon", "immediate"),
            confidence_score=float(result.get("confidence_score", 0.7)),
        )
        logger.info(f"Generated brief: {brief.title}")
        return brief

    except Exception as e:
        logger.error(f"LLM brief generation error: {e}")
        return _generate_fallback_brief(cluster, events)


async def generate_brief_from_events(event_ids: List[str], prompt: str = "") -> MarketingBrief:
    """Generate a brief from manually selected events (on-demand)."""
    events = [store.get_event_by_id(eid) for eid in event_ids]
    events = [e for e in events if e is not None]

    if not events:
        return MarketingBrief(
            title="Manual Brief",
            status=BriefStatus.ERROR,
            trigger="manual",
            executive_summary="No valid events provided.",
        )

    entity_names = list(set(ent.name for e in events for ent in e.entities))

    cluster = SignalCluster(
        theme=prompt or f"Manual analysis: {', '.join(entity_names[:3])}",
        event_ids=event_ids,
        entity_names=entity_names,
        signal_count=len(events),
    )

    brief = await generate_brief_from_cluster(cluster)
    brief.trigger = "manual"
    return brief


def _generate_fallback_brief(cluster: SignalCluster, events: List[Event]) -> MarketingBrief:
    """Generate a structured brief without LLM (fallback)."""
    # Analyze events
    sentiments = Counter(e.sentiment.value for e in events)
    event_types = Counter(e.event_type.value for e in events)
    dominant_sentiment = sentiments.most_common(1)[0][0]

    entity_str = ", ".join(cluster.entity_names[:5])
    type_str = ", ".join(f"{t} ({c})" for t, c in event_types.most_common())

    exec_summary = (
        f"{cluster.signal_count} related signals detected for {entity_str}. "
        f"Signal types: {type_str}. "
        f"Overall sentiment: {dominant_sentiment}."
    )

    actions = []
    if "recall" in event_types:
        actions.append("Immediately update safety messaging for affected products")
        actions.append("Prepare physician talking points addressing safety concerns")
    if "approval" in event_types:
        actions.append("Update promotional materials with new indication data")
        actions.append("Brief sales team on competitive positioning changes")
    if "launch" in event_types:
        actions.append("Assess competitive impact of new market entrant")
        actions.append("Review and refresh brand differentiation messaging")
    if "label_change" in event_types:
        actions.append("Review updated labeling for messaging compliance")
        actions.append("Update medical affairs materials to reflect label changes")
    if "partnership" in event_types:
        actions.append("Monitor partnership developments for competitive intelligence")
    if not actions:
        actions = [
            "Monitor ongoing developments for this entity cluster",
            "Review current messaging for alignment with latest signals",
            "Brief cross-functional team on market intelligence update",
        ]

    return MarketingBrief(
        title=f"Market Intelligence Brief: {entity_str}",
        status=BriefStatus.READY,
        trigger="auto",
        cluster_id=cluster.id,
        source_event_ids=cluster.event_ids,
        entity_names=cluster.entity_names,
        executive_summary=exec_summary,
        competitive_landscape=f"Competitive signals detected for {entity_str} across {len(event_types)} categories.",
        messaging_recommendations=f"Review and adjust physician messaging in light of {dominant_sentiment} sentiment signals.",
        gtm_implications=f"Consider GTM strategy adjustments based on {cluster.signal_count} recent market signals.",
        action_items=actions[:5],
        risk_assessment=f"Key risk: {'negative' if dominant_sentiment == 'negative' else 'rapidly evolving'} market signals require close monitoring.",
        therapeutic_area="general",
        time_horizon="immediate" if cluster.severity.value in ["critical", "high"] else "short-term",
        confidence_score=0.6,
    )


# ---------------------------------------------------------------------------
# 3) AGENTIC LOOP — autonomous detection + brief generation
# ---------------------------------------------------------------------------

async def agentic_scan():
    """The core agentic loop: detect signal clusters, auto-generate briefs.

    This runs periodically via the scheduler. When it finds a meaningful
    cluster of signals that hasn't been briefed yet, it autonomously
    generates a marketing brief and stores it.
    """
    logger.info("🤖 Agentic scan starting...")

    # Detect clusters from last 24h
    clusters = detect_signal_clusters(hours=24, min_signals=2)

    if not clusters:
        logger.info("No actionable signal clusters detected")
        return 0

    briefs_generated = 0
    existing_cluster_ids = {b.cluster_id for b in store.briefs if b.cluster_id}

    for cluster in clusters[:3]:  # Top 3 clusters max per scan
        # Skip if we already briefed similar entities recently
        cluster_key = frozenset(cluster.entity_names)
        already_briefed = any(
            frozenset(b.entity_names) == cluster_key
            for b in store.briefs
            if b.created_at > datetime.now(timezone.utc) - timedelta(hours=12)
        )
        if already_briefed:
            logger.info(f"Skipping already-briefed cluster: {cluster.theme}")
            continue

        # Store the cluster
        store.add_cluster(cluster)

        # Generate the brief
        brief = await generate_brief_from_cluster(cluster)
        store.add_brief(brief)
        briefs_generated += 1
        logger.info(f"🤖 Auto-generated brief: {brief.title}")

    logger.info(f"🤖 Agentic scan complete: {briefs_generated} briefs generated")
    return briefs_generated
