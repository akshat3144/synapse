"""Label Monitor — polls openFDA Drug Labeling (SPL) API for label changes."""

import httpx
import logging
from datetime import datetime, timedelta, timezone
from typing import List

from models import Event, EventType, SourceType, Sentiment, Entity, EntityType
from store import store

logger = logging.getLogger("synapse.labels")

# openFDA Drug Labeling endpoint (Structured Product Labeling)
LABEL_URL = "https://api.fda.gov/drug/label.json"

# Tracked drugs whose labels we care about
TRACKED_DRUGS = [
    "Ozempic", "Humira", "Keytruda", "Dupixent", "Metformin",
    "Eliquis", "Jardiance", "Entresto", "Paxlovid", "Wegovy",
    "semaglutide", "pembrolizumab", "adalimumab", "empagliflozin",
    "apixaban", "sacubitril",
]


async def fetch_label_updates(limit: int = 10) -> List[Event]:
    """Fetch recent drug labeling changes from openFDA SPL endpoint."""
    events = []
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            # Query for recently updated labels
            params = {
                "sort": "effective_time:desc",
                "limit": limit,
            }
            logger.info(f"[FDA Labels] GET {LABEL_URL}")
            resp = await client.get(LABEL_URL, params=params)
            logger.info(f"[FDA Labels] Response {resp.status_code} ({resp.elapsed.total_seconds():.1f}s)")
            if resp.status_code != 200:
                logger.warning(f"FDA Label API returned {resp.status_code}: {resp.text[:200]}")
                return events

            data = resp.json()
            for result in data.get("results", []):
                openfda = result.get("openfda", {})
                brand_names = openfda.get("brand_name", [])
                generic_names = openfda.get("generic_name", [])
                manufacturer = openfda.get("manufacturer_name", [])
                spl_set_id = openfda.get("spl_set_id", [""])[0] if openfda.get("spl_set_id") else result.get("set_id", "")
                effective_time = result.get("effective_time", "")

                brand = brand_names[0] if brand_names else ""
                generic = generic_names[0] if generic_names else ""
                mfr = manufacturer[0] if manufacturer else ""

                # Only care about labels related to our tracked drugs
                all_names = " ".join(brand_names + generic_names).lower()
                is_tracked = any(d.lower() in all_names for d in TRACKED_DRUGS)

                # Extract key label sections that matter for messaging
                indications = result.get("indications_and_usage", [""])[0][:300] if result.get("indications_and_usage") else ""
                warnings = result.get("warnings", [""])[0][:300] if result.get("warnings") else ""
                boxed_warning = result.get("boxed_warning", [""])[0][:300] if result.get("boxed_warning") else ""
                dosage = result.get("dosage_and_administration", [""])[0][:200] if result.get("dosage_and_administration") else ""

                drug_display = brand or generic or "Unknown Drug"
                title = f"Label Update: {drug_display}"
                if mfr:
                    title += f" ({mfr})"
                if effective_time:
                    title += f" [{effective_time}]"

                sections_changed = []
                if indications:
                    sections_changed.append("indications")
                if boxed_warning:
                    sections_changed.append("boxed warning")
                if warnings:
                    sections_changed.append("warnings")
                if dosage:
                    sections_changed.append("dosage")

                summary = f"FDA label update for {drug_display}."
                if mfr:
                    summary += f" Manufacturer: {mfr}."
                if effective_time and len(effective_time) >= 8:
                    summary += f" Effective: {effective_time[:4]}-{effective_time[4:6]}-{effective_time[6:8]}."
                if sections_changed:
                    summary += f" Updated sections: {', '.join(sections_changed)}."
                if boxed_warning:
                    summary += f" ⚠ BOXED WARNING: {boxed_warning[:200]}."
                if warnings and not boxed_warning:
                    summary += f" Warnings: {warnings[:200]}."
                if indications:
                    summary += f" Indications: {indications[:250]}."
                if dosage:
                    summary += f" Dosage: {dosage[:150]}."

                # Determine sentiment
                sentiment = Sentiment.NEUTRAL
                if boxed_warning:
                    sentiment = Sentiment.NEGATIVE
                elif "expanded" in (indications + dosage).lower() or "new indication" in (indications + dosage).lower():
                    sentiment = Sentiment.POSITIVE

                entities = []
                if brand:
                    entities.append(Entity(name=brand.title(), type=EntityType.DRUG))
                if mfr:
                    entities.append(Entity(name=mfr, type=EntityType.COMPANY))

                relevance = 0.85 if is_tracked else 0.60
                if boxed_warning:
                    relevance = 0.95

                # Use FDA JSON API URL directly (human-readable pages may be invalid)
                label_url = f"https://api.fda.gov/drug/label.json?search=set_id:{spl_set_id}" if spl_set_id else ""

                event = Event(
                    title=title,
                    summary=summary[:500],
                    event_type=EventType.LABEL_CHANGE,
                    source=SourceType.FDA,
                    sentiment=sentiment,
                    entities=entities,
                    relevance_score=relevance,
                    url=label_url,
                    raw_data={
                        "brand_name": brand,
                        "generic_name": generic,
                        "manufacturer": mfr,
                        "has_boxed_warning": bool(boxed_warning),
                        "sections_changed": sections_changed,
                    },
                )
                events.append(event)

    except Exception as e:
        logger.error(f"Error fetching FDA label updates: {e}")

    return events


async def poll_labels():
    """Main polling function called by scheduler."""
    logger.info("Polling FDA for label updates...")
    label_events = await fetch_label_updates(limit=5)

    new_count = 0
    for event in label_events:
        # Dedup by URL (unique per label SPL set ID) instead of title
        if event.url and not store.event_url_exists(event.url):
            store.add_event(event)
            new_count += 1
        elif not event.url and not store.event_title_exists(event.title):
            store.add_event(event)
            new_count += 1

    # Update FDA source counter (shared with fda_monitor)
    store.update_source(
        SourceType.FDA,
        last_fetch=datetime.now(timezone.utc),
        events_fetched=new_count,
        status="connected"
    )
    logger.info(f"Label poll complete: {new_count} new label events")
    return new_count
