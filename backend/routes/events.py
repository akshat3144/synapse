"""Event routes — list, get, stats, search."""

from fastapi import APIRouter, Query, HTTPException
from typing import Optional, List
from datetime import datetime, timedelta, timezone
from collections import Counter

from models import EventType, SourceType, Sentiment, EntityType
from store import store
from services.summarizer import semantic_search_rerank

router = APIRouter(prefix="/api/v1", tags=["events"])


@router.get("/events")
async def list_events(
    type: Optional[str] = None,
    source: Optional[str] = None,
    sentiment: Optional[str] = None,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    event_type = EventType(type) if type else None
    source_type = SourceType(source) if source else None
    sentiment_type = Sentiment(sentiment) if sentiment else None

    events = store.get_events(
        event_type=event_type,
        source=source_type,
        sentiment=sentiment_type,
        limit=limit,
        offset=offset,
    )
    return {
        "events": [e.model_dump() for e in events],
        "total": len(store.events),
        "limit": limit,
        "offset": offset,
    }


@router.get("/events/stats")
async def get_stats():
    return store.get_stats()


@router.get("/events/{event_id}")
async def get_event(event_id: str):
    event = store.get_event_by_id(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event.model_dump()


@router.get("/search")
async def search_events(
    q: str = Query(..., min_length=1),
    limit: int = Query(20, ge=1, le=50),
):
    results = await semantic_search_rerank(q, store.events, top_k=limit)
    return {
        "query": q,
        "results": [e.model_dump() for e in results],
        "count": len(results),
    }


@router.get("/trends")
async def get_trends(range: str = Query("7d")):
    # Parse range
    days = {"24h": 1, "7d": 7, "30d": 30, "90d": 90}.get(range, 7)
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    filtered = [e for e in store.events if e.created_at >= cutoff]

    # Event volume by day
    from collections import defaultdict
    daily = defaultdict(lambda: {"count": 0, "approvals": 0, "recalls": 0, "launches": 0, "partnerships": 0, "news": 0})
    for e in filtered:
        day = e.created_at.strftime("%Y-%m-%d")
        daily[day]["count"] += 1
        if e.event_type == EventType.APPROVAL:
            daily[day]["approvals"] += 1
        elif e.event_type == EventType.RECALL:
            daily[day]["recalls"] += 1
        elif e.event_type == EventType.LAUNCH:
            daily[day]["launches"] += 1
        elif e.event_type == EventType.PARTNERSHIP:
            daily[day]["partnerships"] += 1
        else:
            daily[day]["news"] += 1

    event_volume = [{"date": d, **v} for d, v in sorted(daily.items())]

    # Sentiment by day
    sent_daily = defaultdict(lambda: {"positive": 0, "negative": 0, "neutral": 0})
    for e in filtered:
        day = e.created_at.strftime("%Y-%m-%d")
        sent_daily[day][e.sentiment.value] += 1
    sentiment_trend = [{"date": d, **v} for d, v in sorted(sent_daily.items())]

    # Top entities
    company_counts = Counter()
    drug_counts = Counter()
    for e in filtered:
        for ent in e.entities:
            if ent.type == EntityType.COMPANY:
                company_counts[ent.name] += 1
            elif ent.type == EntityType.DRUG:
                drug_counts[ent.name] += 1

    top_companies = [{"name": n, "type": "company", "count": c} for n, c in company_counts.most_common(10)]
    top_drugs = [{"name": n, "type": "drug", "count": c} for n, c in drug_counts.most_common(10)]

    # Event type distribution
    type_counts = Counter(e.event_type.value for e in filtered)
    distribution = dict(type_counts)

    return {
        "range": range,
        "event_volume": event_volume,
        "sentiment_trend": sentiment_trend,
        "top_companies": top_companies,
        "top_drugs": top_drugs,
        "event_type_distribution": distribution,
    }
