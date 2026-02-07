"""News Crawler — fetches pharma news from NewsAPI."""

import httpx
import logging
from datetime import datetime, timedelta, timezone
from typing import List

from config import settings
from models import Event, EventType, SourceType, Sentiment, Entity, EntityType
from store import store

logger = logging.getLogger("synapse.news")

NEWSAPI_URL = "https://newsapi.org/v2/everything"

PHARMA_KEYWORDS = [
    "pharmaceutical", "FDA approval", "drug recall", "clinical trial",
    "pharma merger", "biotech", "drug launch", "pharmaceutical partnership",
    "Pfizer", "Novo Nordisk", "Eli Lilly", "AbbVie", "Merck",
    "Ozempic", "Keytruda", "Humira", "GLP-1"
]


def _classify_event_type(title: str, description: str) -> EventType:
    """Classify news into event types based on keywords."""
    text = f"{title} {description}".lower()
    if any(w in text for w in ["approval", "approved", "fda approves", "clearance"]):
        return EventType.APPROVAL
    elif any(w in text for w in ["recall", "withdrawal", "safety alert", "warning"]):
        return EventType.RECALL
    elif any(w in text for w in ["launch", "launches", "released", "rollout"]):
        return EventType.LAUNCH
    elif any(w in text for w in ["partnership", "collaboration", "deal", "merger", "acquisition", "joint venture"]):
        return EventType.PARTNERSHIP
    elif any(w in text for w in ["lawsuit", "litigation", "sued", "settlement", "legal"]):
        return EventType.LAWSUIT
    elif any(w in text for w in ["trial", "phase", "clinical", "endpoint", "efficacy"]):
        return EventType.CLINICAL_TRIAL
    elif any(w in text for w in ["label change", "label update", "labeling", "prescribing information", "new indication"]):
        return EventType.LABEL_CHANGE
    return EventType.NEWS


def _detect_sentiment(title: str, description: str) -> Sentiment:
    """Basic keyword sentiment detection."""
    text = f"{title} {description}".lower()
    positive = ["approved", "success", "breakthrough", "positive", "growth", "surges", "gains", "launches", "partnership"]
    negative = ["recall", "fails", "lawsuit", "warning", "contamination", "death", "adverse", "decline", "loss"]

    pos_count = sum(1 for w in positive if w in text)
    neg_count = sum(1 for w in negative if w in text)

    if pos_count > neg_count:
        return Sentiment.POSITIVE
    elif neg_count > pos_count:
        return Sentiment.NEGATIVE
    return Sentiment.NEUTRAL


def _extract_entities(title: str, description: str) -> List[Entity]:
    """Extract known entities from text."""
    text = f"{title} {description}"
    entities = []

    companies = {
        "Pfizer": "Pfizer", "Novo Nordisk": "Novo Nordisk", "Eli Lilly": "Eli Lilly",
        "AbbVie": "AbbVie", "Merck": "Merck", "Johnson & Johnson": "Johnson & Johnson",
        "J&J": "Johnson & Johnson", "GSK": "GSK", "GlaxoSmithKline": "GSK",
        "Roche": "Roche", "AstraZeneca": "AstraZeneca", "Novartis": "Novartis",
        "Moderna": "Moderna", "Sanofi": "Sanofi", "Regeneron": "Regeneron",
        "Amgen": "Amgen", "Bristol-Myers": "Bristol-Myers Squibb", "BMS": "Bristol-Myers Squibb",
    }
    drugs = {
        "Ozempic": "Ozempic", "semaglutide": "Ozempic", "Humira": "Humira",
        "adalimumab": "Humira", "Keytruda": "Keytruda", "pembrolizumab": "Keytruda",
        "Dupixent": "Dupixent", "dupilumab": "Dupixent", "Metformin": "Metformin",
        "Abrysvo": "Abrysvo", "Eliquis": "Eliquis", "apixaban": "Eliquis",
        "Jardiance": "Jardiance", "empagliflozin": "Jardiance", "Entresto": "Entresto",
        "Paxlovid": "Paxlovid", "Wegovy": "Wegovy",
    }

    seen = set()
    for keyword, canonical in companies.items():
        if keyword in text and canonical not in seen:
            entities.append(Entity(name=canonical, type=EntityType.COMPANY))
            seen.add(canonical)

    for keyword, canonical in drugs.items():
        if keyword in text and canonical not in seen:
            entities.append(Entity(name=canonical, type=EntityType.DRUG))
            seen.add(canonical)

    return entities


async def fetch_pharma_news(limit: int = 10) -> List[Event]:
    """Fetch pharma news from NewsAPI."""
    if not settings.news_api_key:
        logger.warning("NewsAPI key not set, skipping news fetch")
        return []

    events = []
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            # Rotate through keyword groups
            query = " OR ".join(PHARMA_KEYWORDS[:5])
            params = {
                "q": query,
                "apiKey": settings.news_api_key,
                "language": "en",
                "sortBy": "publishedAt",
                "pageSize": limit,
            }
            resp = await client.get(NEWSAPI_URL, params=params)
            if resp.status_code != 200:
                logger.warning(f"NewsAPI returned {resp.status_code}: {resp.text[:200]}")
                return events

            data = resp.json()
            for article in data.get("articles", []):
                title = article.get("title", "")
                description = article.get("description", "") or ""
                url = article.get("url", "")
                published = article.get("publishedAt", "")

                if not title or title == "[Removed]":
                    continue

                event_type = _classify_event_type(title, description)
                sentiment = _detect_sentiment(title, description)
                entities = _extract_entities(title, description)

                created_at = datetime.now(timezone.utc)
                if published:
                    try:
                        created_at = datetime.fromisoformat(published.replace("Z", "+00:00"))
                    except:
                        pass

                event = Event(
                    title=title,
                    summary=description[:500] if description else f"News article: {title}",
                    event_type=event_type,
                    source=SourceType.NEWS,
                    sentiment=sentiment,
                    entities=entities,
                    relevance_score=0.6 + (0.1 * len(entities)),
                    url=url,
                    raw_data=article,
                    created_at=created_at,
                )
                events.append(event)

    except Exception as e:
        logger.error(f"Error fetching news: {e}")

    return events


async def poll_news():
    """Main polling function called by scheduler."""
    logger.info("Polling NewsAPI for pharma news...")
    news_events = await fetch_pharma_news(limit=10)

    new_count = 0
    for event in news_events:
        existing_titles = {e.title.lower() for e in store.events}
        if event.title.lower() not in existing_titles:
            store.add_event(event)
            new_count += 1

    store.update_source(
        SourceType.NEWS,
        last_fetch=datetime.now(timezone.utc),
        events_fetched=store.sources[1].events_fetched + new_count,
        status="connected" if settings.news_api_key else "no api key"
    )
    logger.info(f"News poll complete: {new_count} new events")
    return new_count
