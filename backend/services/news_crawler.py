"""News Crawler — fetches pharma news from NewsAPI."""

import httpx
import logging
import re
from datetime import datetime, timedelta, timezone
from typing import List

from config import settings
from models import Event, EventType, SourceType, Sentiment, Entity, EntityType
from store import store

logger = logging.getLogger("synapse.news")

NEWSAPI_URL = "https://newsapi.org/v2/everything"

# Reputable pharma / health / business news domains only
PHARMA_DOMAINS = ",".join([
    "reuters.com",
    "bloomberg.com",
    "fiercepharma.com",
    "biopharmadive.com",
    "statnews.com",
    "endpoints.news",
    "pharmatimes.com",
    "healio.com",
    "medscape.com",
    "biospace.com",
    "evaluate.com",
    "pharmavoice.com",
    "drugdiscoverytrends.com",
    "wsj.com",
    "cnbc.com",
    "bbc.com",
])

PHARMA_KEYWORDS = [
    "pharmaceutical", "FDA approval", "drug recall", "clinical trial",
    "pharma merger", "biotech", "drug launch", "pharmaceutical partnership",
    "Pfizer", "Novo Nordisk", "Eli Lilly", "AbbVie", "Merck",
    "Ozempic", "Keytruda", "Humira", "GLP-1"
]

# Words that indicate pharma-relevance in title/description.
# These are narrower than general "health" terms to reduce false positives.
_RELEVANCE_SIGNALS = {
    "pharma", "pharmaceutical", "fda approval", "fda recall",
    "ema", "biotech", "clinical trial", "therapy", "treatment",
    "drug approval", "drug recall", "drug launch", "drug pipeline",
    "pipeline", "oncology", "vaccine", "biologic", "biosimilar",
    "generic drug", "patent expiry", "patent cliff", "dosage",
    "efficacy", "adverse event", "prescribing information",
    "molecule", "compound", "blockbuster drug", "orphan drug",
    "new indication", "label change", "drug maker", "drugmaker",
}

# Standalone signal words: any single match = relevant
_STRONG_SIGNALS = {
    "pharma", "pharmaceutical", "biotech", "fda", "ema",
    "clinical trial", "oncology", "biosimilar", "drugmaker",
}

# Pre-compiled regex patterns for word-boundary matching
_STRONG_RE = re.compile(
    r"\b(?:" + "|".join(re.escape(s) for s in _STRONG_SIGNALS) + r")\b",
    re.IGNORECASE,
)
_SIGNAL_RE = re.compile(
    r"\b(?:" + "|".join(re.escape(s) for s in _RELEVANCE_SIGNALS) + r")\b",
    re.IGNORECASE,
)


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


def _is_pharma_relevant(title: str, description: str) -> bool:
    """Return True if the article looks pharma-relevant.

    Three-tier check:
      1. Known pharma company or drug name → always relevant.
      2. Any single strong signal word → relevant.
      3. ≥2 general signal phrases → relevant.
    """
    text = f"{title} {description}".lower()

    # Tier 1: known companies / drugs (fast path)
    known = [
        "pfizer", "novo nordisk", "eli lilly", "abbvie", "merck",
        "johnson & johnson", "roche", "novartis", "astrazeneca", "moderna",
        "sanofi", "amgen", "gsk", "regeneron", "bristol-myers",
        "ozempic", "keytruda", "humira", "dupixent", "wegovy",
        "eliquis", "jardiance", "entresto", "paxlovid", "semaglutide",
    ]
    if any(k in text for k in known):
        return True

    # Tier 2: strong single-signal words (word-boundary match)
    if _STRONG_RE.search(text):
        return True

    # Tier 3: general signal phrases, need ≥2 (word-boundary match)
    hits = len(_SIGNAL_RE.findall(text))
    return hits >= 2


async def fetch_pharma_news(limit: int = 10) -> List[Event]:
    """Fetch pharma news from NewsAPI (restricted to health/pharma domains)."""
    if not settings.news_api_key:
        logger.warning("NewsAPI key not set, skipping news fetch")
        return []

    events = []
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            query = '(pharmaceutical OR "FDA approval" OR "drug recall" OR "clinical trial" OR biotech OR pharma) AND (health OR medicine OR drug)'
            # Use `from` param — 7-day rolling window to catch articles we haven't seen
            from_date = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%dT%H:%M:%S")
            params = {
                "q": query,
                "apiKey": settings.news_api_key,
                "language": "en",
                "sortBy": "publishedAt",
                "pageSize": min(limit * 3, 100),  # fetch extra, filter later
                "from": from_date,
            }
            logger.info(f"[NewsAPI] GET {NEWSAPI_URL} | from={from_date}")
            resp = await client.get(NEWSAPI_URL, params=params)
            logger.info(f"[NewsAPI] Response {resp.status_code} ({resp.elapsed.total_seconds():.1f}s)")
            if resp.status_code != 200:
                logger.warning(f"NewsAPI returned {resp.status_code}: {resp.text[:200]}")
                return events

            data = resp.json()
            total_results = data.get("totalResults", 0)
            articles = data.get("articles", [])
            logger.info(f"[NewsAPI] {total_results} total results, {len(articles)} returned")

            kept, skipped = 0, 0
            for article in articles:
                title = article.get("title", "")
                description = article.get("description", "") or ""
                url = article.get("url", "")
                published = article.get("publishedAt", "")

                if not title or title == "[Removed]":
                    continue

                # Post-fetch relevance filter
                if not _is_pharma_relevant(title, description):
                    skipped += 1
                    continue
                kept += 1

                event_type = _classify_event_type(title, description)
                sentiment = _detect_sentiment(title, description)
                entities = _extract_entities(title, description)

                created_at = datetime.now(timezone.utc)
                published_at = None
                if published:
                    try:
                        published_at = datetime.fromisoformat(published.replace("Z", "+00:00"))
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
                    raw_data={**article, "published_at": published_at.isoformat() if published_at else None},
                    created_at=created_at,
                )
                if len(events) >= limit:
                    break
                events.append(event)

            logger.info(f"[NewsAPI] Kept {kept} relevant, skipped {skipped} irrelevant articles")

    except Exception as e:
        logger.error(f"Error fetching news: {e}")

    return events


async def poll_news():
    """Main polling function called by scheduler."""
    logger.info("Polling NewsAPI for pharma news...")
    news_events = await fetch_pharma_news(limit=15)

    new_count = 0
    for event in news_events:
        # Dedup by URL (unique per article) instead of title
        if event.url and not store.event_url_exists(event.url):
            store.add_event(event)
            new_count += 1
        elif not event.url and not store.event_title_exists(event.title):
            store.add_event(event)
            new_count += 1

    store.update_source(
        SourceType.NEWS,
        last_fetch=datetime.now(timezone.utc),
        events_fetched=new_count,
        status="connected" if settings.news_api_key else "no api key"
    )
    logger.info(f"News poll complete: {new_count} new events")
    return new_count
