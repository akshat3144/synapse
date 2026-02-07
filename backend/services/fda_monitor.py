"""FDA Monitor — polls openFDA for drug events, recalls, approvals."""

import httpx
import logging
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from models import Event, EventType, SourceType, Sentiment, Entity, EntityType
from store import store

logger = logging.getLogger("synapse.fda")

OPENFDA_BASE = "https://api.fda.gov"

# Endpoints
DRUG_EVENTS_URL = f"{OPENFDA_BASE}/drug/event.json"
RECALLS_URL = f"{OPENFDA_BASE}/drug/enforcement.json"
APPROVALS_URL = f"{OPENFDA_BASE}/drug/drugsfda.json"


async def fetch_fda_recalls(limit: int = 10) -> List[Event]:
    """Fetch recent drug recalls/enforcement actions from openFDA."""
    events = []
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            params = {
                "sort": "report_date:desc",
                "limit": limit,
            }
            logger.info(f"[FDA Recalls] GET {RECALLS_URL}")
            resp = await client.get(RECALLS_URL, params=params)
            logger.info(f"[FDA Recalls] Response {resp.status_code} ({resp.elapsed.total_seconds():.1f}s)")
            if resp.status_code != 200:
                logger.warning(f"FDA recalls API returned {resp.status_code}: {resp.text[:200]}")
                return events

            data = resp.json()
            for result in data.get("results", []):
                product = result.get("product_description", "Unknown Product")
                reason = result.get("reason_for_recall", "")
                classification = result.get("classification", "")
                status = result.get("status", "")
                recalling_firm = result.get("recalling_firm", "")

                title = f"FDA Recall ({classification}): {recalling_firm} - {product[:80]}"
                summary = f"{reason[:300]}. Status: {status}. Classification: {classification}."

                entities = []
                if recalling_firm:
                    entities.append(Entity(name=recalling_firm, type=EntityType.COMPANY))

                event = Event(
                    title=title,
                    summary=summary,
                    event_type=EventType.RECALL,
                    source=SourceType.FDA,
                    sentiment=Sentiment.NEGATIVE,
                    entities=entities,
                    relevance_score=0.85 if classification == "Class I" else 0.70,
                    url="https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts",
                    raw_data=result,
                )
                events.append(event)

    except Exception as e:
        logger.error(f"Error fetching FDA recalls: {e}")

    return events


async def fetch_fda_drug_events(limit: int = 10) -> List[Event]:
    """Fetch recent adverse drug events from openFDA."""
    events = []
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            params = {
                "sort": "receivedate:desc",
                "limit": limit,
            }
            logger.info(f"[FDA Events] GET {DRUG_EVENTS_URL}")
            resp = await client.get(DRUG_EVENTS_URL, params=params)
            logger.info(f"[FDA Events] Response {resp.status_code} ({resp.elapsed.total_seconds():.1f}s)")
            if resp.status_code != 200:
                logger.warning(f"FDA drug events API returned {resp.status_code}: {resp.text[:200]}")
                return events

            data = resp.json()
            for result in data.get("results", []):
                drugs = result.get("patient", {}).get("drug", [])
                reactions = result.get("patient", {}).get("reaction", [])
                serious = result.get("serious", 0)

                drug_names = [d.get("medicinalproduct", "Unknown") for d in drugs[:3]]
                reaction_names = [r.get("reactionmeddrapt", "") for r in reactions[:3]]

                title = f"Adverse Event Report: {', '.join(drug_names)}"
                summary = f"Reported reactions: {', '.join(reaction_names)}. Serious: {'Yes' if serious else 'No'}."

                entities = [Entity(name=name, type=EntityType.DRUG) for name in drug_names if name != "Unknown"]

                event = Event(
                    title=title,
                    summary=summary,
                    event_type=EventType.NEWS,
                    source=SourceType.FDA,
                    sentiment=Sentiment.NEGATIVE if serious else Sentiment.NEUTRAL,
                    entities=entities,
                    relevance_score=0.75 if serious else 0.55,
                    url="https://www.fda.gov/drugs/drug-safety-and-availability",
                    raw_data=result,
                )
                events.append(event)

    except Exception as e:
        logger.error(f"Error fetching FDA drug events: {e}")

    return events


async def poll_fda():
    """Main polling function called by scheduler."""
    logger.info("Polling FDA for new data...")
    recalls = await fetch_fda_recalls(limit=5)
    drug_events = await fetch_fda_drug_events(limit=5)
    logger.info(f"[FDA] Fetched {len(recalls)} recalls + {len(drug_events)} adverse events")

    new_count = 0
    all_events = recalls + drug_events
    for event in all_events:
        if not store.event_title_exists(event.title):
            store.add_event(event)
            new_count += 1

    store.update_source(
        SourceType.FDA,
        last_fetch=datetime.now(timezone.utc),
        events_fetched=new_count,
        status="connected"
    )
    logger.info(f"FDA poll complete: {new_count} new events")
    return new_count
