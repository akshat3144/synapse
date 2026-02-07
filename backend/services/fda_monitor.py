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
                recall_number = result.get("recall_number", "")
                event_id = result.get("event_id", "")

                title = f"FDA Recall ({classification}): {recalling_firm} - {product[:80]}"
                if recall_number:
                    title = f"FDA Recall {recall_number} ({classification}): {recalling_firm} - {product[:60]}"

                # Build a detailed summary since users can't visit FDA pages directly
                voluntary = result.get("voluntary_mandated", "")
                distribution = result.get("distribution_pattern", "")
                code_info = result.get("code_info", "")
                initiation_date = result.get("recall_initiation_date", "")
                city = result.get("city", "")
                state = result.get("state", "")
                notification = result.get("initial_firm_notification", "")

                summary_parts = []
                summary_parts.append(f"Reason: {reason[:400]}." if reason else "")
                summary_parts.append(f"Product: {product[:200]}." if product else "")
                summary_parts.append(f"Classification: {classification}. Status: {status}.")
                if voluntary:
                    summary_parts.append(f"Type: {voluntary}.")
                if initiation_date:
                    formatted_date = f"{initiation_date[:4]}-{initiation_date[4:6]}-{initiation_date[6:]}" if len(initiation_date) == 8 else initiation_date
                    summary_parts.append(f"Initiated: {formatted_date}.")
                if recalling_firm and (city or state):
                    summary_parts.append(f"Firm: {recalling_firm}, {city}, {state}.")
                if distribution:
                    summary_parts.append(f"Distribution: {distribution[:150]}.")
                if code_info:
                    summary_parts.append(f"Lots: {code_info[:150]}.")
                if notification:
                    summary_parts.append(f"Notification: {notification[:100]}.")
                summary = " ".join(p for p in summary_parts if p)

                entities = []
                if recalling_firm:
                    entities.append(Entity(name=recalling_firm, type=EntityType.COMPANY))

                # Use FDA JSON API URL directly (human-readable FDA pages are unreliable)
                recall_api_url = f"https://api.fda.gov/drug/enforcement.json?search=recall_number:{recall_number}" if recall_number else ""

                event = Event(
                    title=title,
                    summary=summary,
                    event_type=EventType.RECALL,
                    source=SourceType.FDA,
                    sentiment=Sentiment.NEGATIVE,
                    entities=entities,
                    relevance_score=0.85 if classification == "Class I" else 0.70,
                    url=recall_api_url,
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
                reaction_names = [r.get("reactionmeddrapt", "") for r in reactions[:5]]
                safety_report_id = result.get("safetyreportid", "")

                title = f"Adverse Event Report: {', '.join(drug_names)}"
                if safety_report_id:
                    title = f"Adverse Event ({safety_report_id}): {', '.join(drug_names)}"

                # Build a detailed summary with all available clinical info
                summary_parts = []
                summary_parts.append(f"Reported reactions: {', '.join(reaction_names)}.")
                summary_parts.append(f"Serious: {'Yes' if serious else 'No'}.")

                # Add reaction outcomes
                outcome_map = {"1": "Recovered", "2": "Recovering", "3": "Not recovered", "4": "Resolved with sequelae", "5": "Fatal", "6": "Unknown"}
                for r in reactions[:5]:
                    outcome_code = r.get("reactionoutcome", "")
                    outcome_label = outcome_map.get(str(outcome_code), "")
                    if outcome_label and r.get("reactionmeddrapt"):
                        summary_parts.append(f"{r['reactionmeddrapt']}: {outcome_label}.")

                # Drug details (route, class, indication)
                for d in drugs[:2]:
                    d_openfda = d.get("openfda", {})
                    brand = d_openfda.get("brand_name", [""])[0]
                    generic = d_openfda.get("generic_name", [""])[0]
                    route = d_openfda.get("route", [""])[0]
                    pharm_class = d_openfda.get("pharm_class_epc", [""])[0]
                    indication = d.get("drugindication", "")
                    mfr = d_openfda.get("manufacturer_name", [""])[0]
                    if brand and generic:
                        summary_parts.append(f"Drug: {brand} ({generic}).")
                    if route:
                        summary_parts.append(f"Route: {route}.")
                    if pharm_class:
                        summary_parts.append(f"Class: {pharm_class}.")
                    if indication:
                        summary_parts.append(f"Indication: {indication[:120]}.")
                    if mfr:
                        summary_parts.append(f"Manufacturer: {mfr}.")

                # Patient demographics
                patient = result.get("patient", {})
                age = patient.get("patientonsetage", "")
                sex_code = patient.get("patientsex", "")
                sex_map = {"1": "Male", "2": "Female"}
                sex = sex_map.get(str(sex_code), "")
                if age or sex:
                    demo = "Patient:"
                    if sex:
                        demo += f" {sex}"
                    if age:
                        demo += f", age {age}"
                    summary_parts.append(f"{demo}.")

                # Clinical narrative
                narrative = patient.get("summary", {}).get("narrativeincludeclinical", "")
                if narrative:
                    summary_parts.append(f"Narrative: {narrative[:200]}.")

                # Sender org
                sender_org = result.get("sender", {}).get("senderorganization", "")
                if sender_org:
                    summary_parts.append(f"Reported by: {sender_org}.")

                summary = " ".join(p for p in summary_parts if p)

                entities = [Entity(name=name, type=EntityType.DRUG) for name in drug_names if name != "Unknown"]

                # Use FDA JSON API URL directly (human-readable FDA pages are unreliable)
                event_api_url = f"https://api.fda.gov/drug/event.json?search=safetyreportid:%22{safety_report_id}%22" if safety_report_id else ""

                event = Event(
                    title=title,
                    summary=summary,
                    event_type=EventType.NEWS,
                    source=SourceType.FDA,
                    sentiment=Sentiment.NEGATIVE if serious else Sentiment.NEUTRAL,
                    entities=entities,
                    relevance_score=0.75 if serious else 0.55,
                    url=event_api_url,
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
        # Dedup by URL (unique per report) instead of title
        if event.url and not store.event_url_exists(event.url):
            store.add_event(event)
            new_count += 1
        elif not event.url and not store.event_title_exists(event.title):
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
