"""Clinical Trials Monitor — polls ClinicalTrials.gov for updates."""

import httpx
import logging
from datetime import datetime, timedelta, timezone
from typing import List

from models import Event, EventType, SourceType, Sentiment, Entity, EntityType
from store import store

logger = logging.getLogger("synapse.clinical")

CT_API_BASE = "https://clinicaltrials.gov/api/v2/studies"

PHARMA_TERMS = ["Ozempic", "Keytruda", "Humira", "Dupixent", "Jardiance",
                "Entresto", "Paxlovid", "Eliquis", "semaglutide", "pembrolizumab",
                "oncology", "diabetes", "cardiovascular"]


async def fetch_clinical_trials(limit: int = 10) -> List[Event]:
    """Fetch recent clinical trial updates from ClinicalTrials.gov."""
    events = []
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            # Only fetch studies updated in the last 7 days
            since = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")
            params = {
                "format": "json",
                "pageSize": limit,
                "sort": "LastUpdatePostDate:desc",
                "query.term": "pharmaceutical OR drug OR therapy",
                "filter.advanced": f"AREA[LastUpdatePostDate]RANGE[{since},MAX]",
            }
            logger.info(f"[ClinicalTrials] GET {CT_API_BASE}")
            resp = await client.get(CT_API_BASE, params=params)
            logger.info(f"[ClinicalTrials] Response {resp.status_code} ({resp.elapsed.total_seconds():.1f}s)")
            if resp.status_code != 200:
                logger.warning(f"ClinicalTrials.gov API returned {resp.status_code}: {resp.text[:200]}")
                return events

            data = resp.json()
            studies = data.get("studies", [])
            logger.info(f"[ClinicalTrials] Got {len(studies)} studies")

            for study in studies:
                protocol = study.get("protocolSection", {})
                id_module = protocol.get("identificationModule", {})
                status_module = protocol.get("statusModule", {})
                desc_module = protocol.get("descriptionModule", {})
                sponsor_module = protocol.get("sponsorCollaboratorsModule", {})

                nct_id = id_module.get("nctId", "")
                title = id_module.get("briefTitle", "Clinical Trial Update")
                description = desc_module.get("briefSummary", "")
                overall_status = status_module.get("overallStatus", "")

                # Extract sponsor
                entities = []
                lead_sponsor = sponsor_module.get("leadSponsor", {})
                sponsor_name = lead_sponsor.get("name", "")
                if sponsor_name:
                    entities.append(Entity(name=sponsor_name, type=EntityType.COMPANY))

                # Determine sentiment
                sentiment = Sentiment.NEUTRAL
                if overall_status in ["Completed", "Active, not recruiting"]:
                    sentiment = Sentiment.POSITIVE
                elif overall_status in ["Terminated", "Withdrawn", "Suspended"]:
                    sentiment = Sentiment.NEGATIVE

                event = Event(
                    title=f"Clinical Trial: {title[:120]}",
                    summary=f"{description[:400]}. Status: {overall_status}." if description else f"Trial {nct_id} status: {overall_status}",
                    event_type=EventType.CLINICAL_TRIAL,
                    source=SourceType.CLINICAL_TRIALS,
                    sentiment=sentiment,
                    entities=entities,
                    relevance_score=0.70,
                    url=f"https://clinicaltrials.gov/study/{nct_id}",
                    raw_data={"nct_id": nct_id, "status": overall_status},
                )
                events.append(event)

    except Exception as e:
        logger.error(f"Error fetching clinical trials: {e}")

    return events


async def poll_clinical_trials():
    """Main polling function called by scheduler."""
    logger.info("Polling ClinicalTrials.gov...")
    trial_events = await fetch_clinical_trials(limit=15)

    new_count = 0
    for event in trial_events:
        # Dedup by URL (contains unique NCT ID) instead of title
        if event.url and not store.event_url_exists(event.url):
            store.add_event(event)
            new_count += 1
        elif not event.url and not store.event_title_exists(event.title):
            store.add_event(event)
            new_count += 1

    store.update_source(
        SourceType.CLINICAL_TRIALS,
        last_fetch=datetime.now(timezone.utc),
        events_fetched=new_count,
        status="connected"
    )
    logger.info(f"Clinical trials poll complete: {new_count} new events")
    return new_count
