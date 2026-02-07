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
    AlertSeverity, EventType, Sentiment,
    SituationAnalysis, StrategicObjective, StrategicFrameworks,
    SWOTAnalysis, SWOTEntry, PortersFiveForces, PorterForce,
    TargetAudience, ActionPriority, GTMPhase, GTMImplications,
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

BRIEF_SYSTEM_PROMPT = """You are Synapse, an independent pharmaceutical market analyst. You produce concise, executive-grade market briefs.

RULES:
- You are a NEUTRAL analyst. Do NOT take the perspective of any company in the signals. Analyze market-wide impact.
- Do NOT invent numbers, percentages, market sizes, or timelines. Use only qualitative descriptors (high/moderate/low/material/limited).
- If something is inferred, say so. If unknown, say so.
- Be specific to the therapeutic area and market segment. No generic filler.

CRITICAL FRAMING:
Generate objective market intelligence for pharma marketers at unknown companies. Follow these principles:
1. WINNERS/LOSERS: Describe who wins and who loses in the market — not "your company." Frame all dynamics at the market level.
2. OPTIONALITY: Provide strategic playbooks for different positions (market leader / challenger / directly affected company / bystander). Let the reader self-select their position.
3. QUANTIFY: Use market sizing, share estimates, and historical patterns where available. Cite all assumptions clearly. If data is unavailable, state that explicitly.
4. COMPARABLE EVENTS: Reference 2-3 similar historical situations with outcomes (e.g., past FDA actions, competitive launches, patent cliffs) to anchor the analysis.
5. ACTIONABLE: Give specific tactics marketers can adapt to their situation — not personalized "do this" advice. Frame as "Companies with X position should consider Y" NOT "You should do Z."
Write like a Bloomberg terminal report: specific enough to execute, objective enough for any marketer to interpret for their own context. Make it adaptable, not prescriptive.

Respond ONLY in valid JSON matching this exact structure:

{
  "title": "Concise market-level title",
  "situation_analysis": {
    "what_happened": "Fact-based, neutral summary of the event",
    "why_it_matters": "Market-wide commercial implications",
    "window_of_action": "immediate / near-term / medium-term"
  },
  "strategic_objective": {
    "primary_objective": "Key strategic question this raises for the market",
    "secondary_objective": "Secondary risk or opportunity created",
    "definition_of_success": "What a well-positioned stakeholder would achieve"
  },
  "strategic_frameworks": {
    "swot_analysis": {
      "strengths": [{"factor": "", "strategic_relevance": "", "competitive_implication": "", "strategic_response": ""}],
      "weaknesses": [{"factor": "", "strategic_relevance": "", "competitive_implication": "", "strategic_response": ""}],
      "opportunities": [{"factor": "", "strategic_relevance": "", "competitive_implication": "", "strategic_response": ""}],
      "threats": [{"factor": "", "strategic_relevance": "", "competitive_implication": "", "strategic_response": ""}],
      "synthesis": "What to exploit, protect, and avoid"
    },
    "porters_five_forces": {
      "threat_of_new_entrants": {"force_intensity": "low/moderate/high", "core_drivers": [], "strategic_implication": "", "recommended_posture": ""},
      "bargaining_power_of_buyers": {"force_intensity": "", "core_drivers": [], "strategic_implication": "", "recommended_posture": ""},
      "bargaining_power_of_suppliers": {"force_intensity": "", "core_drivers": [], "strategic_implication": "", "recommended_posture": ""},
      "threat_of_substitutes": {"force_intensity": "", "core_drivers": [], "strategic_implication": "", "recommended_posture": ""},
      "competitive_rivalry": {"force_intensity": "", "core_drivers": [], "strategic_implication": "", "recommended_posture": ""},
      "overall_industry_assessment": "Attractiveness shift + recommended posture"
    },
    "integrated_strategic_insights": "Synthesize SWOT+Porter into: strategy type favored, where opportunity concentrates, where risk concentrates, key trade-offs"
  },
  "target_audiences": [{"who": "Stakeholder segment", "why_they_matter": "Why this event affects them", "strategic_intent": "defensive/opportunistic/wait-and-see"}],
  "messaging_strategy": "How market narrative shifts. Key themes, objections, narratives to avoid.",
  "gtm_implications": {
    "immediate_actions": {"market_access": "Formulary/PA/step-therapy impact in 0-30 days", "prescriber_strategy": "Immediate prescriber behavior shifts", "channel_distribution": "Urgent channel adjustments needed", "competitive_positioning": "Immediate competitive response required", "patient_impact": "Immediate patient access/journey changes"},
    "short_term_plan": {"market_access": "Payer strategy adjustments over 1-6 months", "prescriber_strategy": "Specialist vs PCP targeting shifts, line-of-therapy changes", "channel_distribution": "Specialty vs retail, digital vs field rebalancing", "competitive_positioning": "Brand differentiation and positioning evolution", "patient_impact": "Patient support programs, adherence strategy"},
    "long_term_plan": {"market_access": "Structural payer/reimbursement landscape shifts over 6-18 months", "prescriber_strategy": "KOL engagement, guideline influence, medical education", "channel_distribution": "Portfolio-level channel strategy, new distribution models", "competitive_positioning": "Lifecycle management, next-gen pipeline positioning", "patient_impact": "Real-world evidence strategy, outcomes-based value story"},
    "overall_gtm_assessment": "Executive summary of GTM posture: where to invest, defend, and divest"
  },
  "action_priorities": [{"owner": "Stakeholder type", "action": "Specific action", "timeframe": "immediate/near-term/monitor"}],
  "risk_and_uncertainty_assessment": "Key unknowns, leading indicators to watch, triggers for reassessment.",
  "therapeutic_area": "e.g. oncology, cardiology, immunology",
  "time_horizon": "immediate/short-term/long-term"
}

SWOT analyzes the MARKET SEGMENT, not any single company. Porter's forces use buyers=payers/health systems, suppliers=CDMOs/API manufacturers, substitutes=generics/biosimilars/alternative modalities.
GTM must be phase-wise with 3 phases (immediate_actions 0-30d, short_term_plan 1-6mo, long_term_plan 6-18mo). Each phase MUST have all 5 fields filled with 2-3 sentences each: market_access, prescriber_strategy, channel_distribution, competitive_positioning, patient_impact. No empty or one-liner GTM fields.
Provide 2-4 SWOT entries per quadrant, 2-3 core_drivers per force, 3-5 target audiences, 4-6 action priorities.
Output ONLY valid JSON. No markdown, no preamble."""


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
            situation_analysis=SituationAnalysis(what_happened="No events found for this cluster."),
        )

    # Build event digest for the LLM
    event_digest = "\n\n".join([
        f"[{e.event_type.value.upper()}] {e.title}\n"
        f"Sentiment: {e.sentiment.value} | Source: {e.source.value} | Relevance: {e.relevance_score:.0%}\n"
        f"Summary: {e.summary}\n"
        f"Entities: {', '.join(ent.name + ' (' + ent.type.value + ')' for ent in e.entities)}"
        for e in events
    ])

    user_prompt = f"""Analyze these {len(events)} related pharma market signals involving {', '.join(cluster.entity_names)} and generate an executive-grade strategic market brief from the perspective of an independent market analyst:

--- SIGNALS ---
{event_digest}
--- END SIGNALS ---

Generate a comprehensive strategic brief following the exact JSON structure specified. You are an INDEPENDENT ANALYST — do NOT take the perspective of any company mentioned. Analyze the market-wide impact: competitive dynamics, payer/prescriber/patient implications, channel shifts, and strategic trade-offs for all stakeholders in this space. The GTM section must be deeply market-specific with payer segment, prescriber behavior, channel, and patient journey detail."""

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
            max_tokens=5000,
        )

        result = json.loads(response.choices[0].message.content)

        # Parse nested structures
        sit = result.get("situation_analysis", {})
        obj = result.get("strategic_objective", {})
        fw = result.get("strategic_frameworks", {})
        swot_raw = fw.get("swot_analysis", {})
        porter_raw = fw.get("porters_five_forces", {})

        def parse_swot_entries(entries):
            if not isinstance(entries, list):
                return []
            return [SWOTEntry(**e) if isinstance(e, dict) else SWOTEntry(factor=str(e)) for e in entries]

        def parse_porter_force(data):
            if not isinstance(data, dict):
                return PorterForce()
            return PorterForce(**data)

        def parse_target_audiences(items):
            if not isinstance(items, list):
                return []
            return [TargetAudience(**t) if isinstance(t, dict) else TargetAudience(who=str(t)) for t in items]

        def parse_action_priorities(items):
            if not isinstance(items, list):
                return []
            parsed = []
            for item in items:
                if isinstance(item, dict):
                    parsed.append(ActionPriority(**item))
                elif isinstance(item, str):
                    parts = item.split(":", 1)
                    if len(parts) == 2:
                        parsed.append(ActionPriority(owner=parts[0].strip(), action=parts[1].strip(), timeframe=""))
                    else:
                        parsed.append(ActionPriority(owner="", action=item, timeframe=""))
            return parsed

        def parse_gtm_phase(data):
            if not isinstance(data, dict):
                return GTMPhase()
            return GTMPhase(
                market_access=data.get("market_access", ""),
                prescriber_strategy=data.get("prescriber_strategy", ""),
                channel_distribution=data.get("channel_distribution", ""),
                competitive_positioning=data.get("competitive_positioning", ""),
                patient_impact=data.get("patient_impact", ""),
            )

        def parse_gtm_implications(data):
            # Handle both old string format and new structured format
            if isinstance(data, str):
                try:
                    data = json.loads(data)
                except (json.JSONDecodeError, TypeError):
                    return GTMImplications(overall_gtm_assessment=data)
            if not isinstance(data, dict):
                return GTMImplications()
            return GTMImplications(
                immediate_actions=parse_gtm_phase(data.get("immediate_actions")),
                short_term_plan=parse_gtm_phase(data.get("short_term_plan")),
                long_term_plan=parse_gtm_phase(data.get("long_term_plan")),
                overall_gtm_assessment=data.get("overall_gtm_assessment", ""),
            )

        brief = MarketingBrief(
            title=result.get("title", f"Brief: {cluster.theme}"),
            status=BriefStatus.READY,
            trigger="auto",
            cluster_id=cluster.id,
            source_event_ids=cluster.event_ids,
            entity_names=cluster.entity_names,
            situation_analysis=SituationAnalysis(
                what_happened=sit.get("what_happened", ""),
                why_it_matters=sit.get("why_it_matters", ""),
                window_of_action=sit.get("window_of_action", ""),
            ),
            strategic_objective=StrategicObjective(
                primary_objective=obj.get("primary_objective", ""),
                secondary_objective=obj.get("secondary_objective", ""),
                definition_of_success=obj.get("definition_of_success", ""),
            ),
            strategic_frameworks=StrategicFrameworks(
                swot_analysis=SWOTAnalysis(
                    strengths=parse_swot_entries(swot_raw.get("strengths", [])),
                    weaknesses=parse_swot_entries(swot_raw.get("weaknesses", [])),
                    opportunities=parse_swot_entries(swot_raw.get("opportunities", [])),
                    threats=parse_swot_entries(swot_raw.get("threats", [])),
                    synthesis=swot_raw.get("synthesis", ""),
                ),
                porters_five_forces=PortersFiveForces(
                    threat_of_new_entrants=parse_porter_force(porter_raw.get("threat_of_new_entrants")),
                    bargaining_power_of_buyers=parse_porter_force(porter_raw.get("bargaining_power_of_buyers")),
                    bargaining_power_of_suppliers=parse_porter_force(porter_raw.get("bargaining_power_of_suppliers")),
                    threat_of_substitutes=parse_porter_force(porter_raw.get("threat_of_substitutes")),
                    competitive_rivalry=parse_porter_force(porter_raw.get("competitive_rivalry")),
                    overall_industry_assessment=porter_raw.get("overall_industry_assessment", ""),
                ),
                integrated_strategic_insights=fw.get("integrated_strategic_insights", ""),
            ),
            target_audiences=parse_target_audiences(result.get("target_audiences", [])),
            messaging_strategy=result.get("messaging_strategy", ""),
            gtm_implications=parse_gtm_implications(result.get("gtm_implications")),
            action_priorities=parse_action_priorities(result.get("action_priorities", [])),
            risk_and_uncertainty_assessment=result.get("risk_and_uncertainty_assessment", ""),
            therapeutic_area=result.get("therapeutic_area", ""),
            time_horizon=result.get("time_horizon", "immediate"),
            confidence_score=0.0,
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
            situation_analysis=SituationAnalysis(what_happened="No valid events provided."),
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

    what_happened = (
        f"{cluster.signal_count} related signals detected for {entity_str}. "
        f"Signal types: {type_str}."
    )

    actions = []
    if "recall" in event_types:
        actions.append(ActionPriority(owner="Medical Affairs", action="Update safety messaging for affected products", timeframe="immediate"))
        actions.append(ActionPriority(owner="Commercial", action="Prepare physician talking points addressing safety concerns", timeframe="immediate"))
    if "approval" in event_types:
        actions.append(ActionPriority(owner="Brand Team", action="Update promotional materials with new indication data", timeframe="near-term"))
        actions.append(ActionPriority(owner="Sales Leadership", action="Brief sales team on competitive positioning changes", timeframe="near-term"))
    if "launch" in event_types:
        actions.append(ActionPriority(owner="Strategy", action="Assess competitive impact of new market entrant", timeframe="immediate"))
        actions.append(ActionPriority(owner="Brand Team", action="Review and refresh brand differentiation messaging", timeframe="near-term"))
    if "label_change" in event_types:
        actions.append(ActionPriority(owner="Regulatory", action="Review updated labeling for messaging compliance", timeframe="immediate"))
        actions.append(ActionPriority(owner="Medical Affairs", action="Update medical affairs materials to reflect label changes", timeframe="near-term"))
    if "partnership" in event_types:
        actions.append(ActionPriority(owner="Competitive Intelligence", action="Monitor partnership developments for strategic impact", timeframe="monitor"))
    if not actions:
        actions = [
            ActionPriority(owner="Intelligence Team", action="Monitor ongoing developments for this entity cluster", timeframe="monitor"),
            ActionPriority(owner="Brand Team", action="Review current messaging for alignment with latest signals", timeframe="near-term"),
            ActionPriority(owner="Cross-functional", action="Brief leadership team on market intelligence update", timeframe="near-term"),
        ]

    return MarketingBrief(
        title=f"Market Intelligence Brief: {entity_str}",
        status=BriefStatus.READY,
        trigger="auto",
        cluster_id=cluster.id,
        source_event_ids=cluster.event_ids,
        entity_names=cluster.entity_names,
        situation_analysis=SituationAnalysis(
            what_happened=what_happened,
            why_it_matters=f"Overall sentiment is {dominant_sentiment}, requiring strategic attention.",
            window_of_action="immediate" if cluster.severity.value in ["critical", "high"] else "near-term",
        ),
        strategic_objective=StrategicObjective(
            primary_objective="Assess and respond to evolving market signals",
            secondary_objective="Identify actionable opportunities from market shifts",
            definition_of_success="Leadership has clear situational awareness and a prioritized action plan",
        ),
        strategic_frameworks=StrategicFrameworks(
            swot_analysis=SWOTAnalysis(
                strengths=[SWOTEntry(factor="Early signal detection", strategic_relevance="Enables proactive response", competitive_implication="Time advantage over slower competitors", strategic_response="Accelerate decision-making cycle")],
                weaknesses=[SWOTEntry(factor="Incomplete information", strategic_relevance="Limits confidence in directional calls", competitive_implication="Risk of premature action", strategic_response="Establish monitoring triggers before committing resources")],
                opportunities=[SWOTEntry(factor="Market disruption window", strategic_relevance=f"Signals indicate shifting dynamics for {entity_str}", competitive_implication="First-mover advantage available", strategic_response="Prepare contingent response plans")],
                threats=[SWOTEntry(factor=f"{'Negative' if dominant_sentiment == 'negative' else 'Rapidly evolving'} market signals", strategic_relevance="Could worsen competitive position if unaddressed", competitive_implication="Competitors may be acting on same signals", strategic_response="Close monitoring with defined escalation triggers")],
                synthesis=f"Exploit early detection advantage. Protect against incomplete information risk. Avoid premature large-scale resource commitments.",
            ),
            integrated_strategic_insights=f"The {cluster.signal_count} signals for {entity_str} suggest a need for {'defensive positioning' if dominant_sentiment == 'negative' else 'selective engagement'}. Leadership should focus on monitoring and preparedness rather than full commitment until signal clarity improves.",
        ),
        messaging_strategy=f"Review and adjust physician messaging in light of {dominant_sentiment} sentiment signals. Prioritize factual, defensible positioning.",
        gtm_implications=GTMImplications(
            immediate_actions=GTMPhase(
                market_access="Assess whether any formulary or prior authorization changes are triggered by these signals. Monitor payer bulletins.",
                prescriber_strategy="Alert field teams to updated competitive landscape. Prepare talking points for top prescribers.",
                channel_distribution="Evaluate if specialty pharmacy or distribution changes are needed. Ensure supply chain continuity.",
                competitive_positioning="Review current competitive deck for accuracy given new signals. Flag any outdated claims.",
                patient_impact="Monitor patient access and adherence patterns. Prepare patient support resources if disruptions expected.",
            ),
            short_term_plan=GTMPhase(
                market_access="Engage payer account teams for formulary review cycle preparation. Develop updated value dossier if needed.",
                prescriber_strategy="Adjust KOL engagement plan and speaker programs to reflect new market dynamics. Update segmentation if warranted.",
                channel_distribution="Evaluate specialty vs retail pharmacy mix. Consider digital engagement channel expansion.",
                competitive_positioning=f"Refine brand positioning for {entity_str} based on competitive shifts. Update share-of-voice targets.",
                patient_impact="Develop or update patient education materials. Assess hub services adequacy for evolving patient needs.",
            ),
            long_term_plan=GTMPhase(
                market_access="Plan for next contracting cycle with updated evidence package. Monitor policy and guideline shifts.",
                prescriber_strategy="Invest in medical education and guideline influence. Build evidence generation strategy for real-world data.",
                channel_distribution="Explore portfolio-level channel optimization. Evaluate new distribution models and partnerships.",
                competitive_positioning="Lifecycle management planning. Assess pipeline positioning against anticipated competitive entries.",
                patient_impact="Build outcomes-based value narrative. Develop long-term patient engagement and retention strategies.",
            ),
            overall_gtm_assessment=f"Market signals for {entity_str} require phased GTM response. Immediate focus on field readiness and payer monitoring, short-term on positioning refinement, long-term on lifecycle strategy.",
        ),
        action_priorities=actions[:6],
        risk_and_uncertainty_assessment=f"Key risk: {'negative' if dominant_sentiment == 'negative' else 'rapidly evolving'} market signals require close monitoring. Leading indicators: signal volume trajectory, sentiment shift direction, competitive response patterns.",
        therapeutic_area="general",
        time_horizon="immediate" if cluster.severity.value in ["critical", "high"] else "short-term",
        confidence_score=0.0,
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
