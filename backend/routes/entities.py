"""Entity routes — list, add, and analyse tracked entities."""

from fastapi import APIRouter, Query, HTTPException
from pydantic import BaseModel
from collections import Counter

from models import TrackedEntity, EntityType
from store import store

router = APIRouter(prefix="/api/v1", tags=["entities"])


class CreateEntityRequest(BaseModel):
    name: str
    type: str  # "company" or "drug"


@router.get("/entities")
async def list_entities(type: str = None):
    entity_type = None
    if type:
        try:
            entity_type = EntityType(type)
        except ValueError:
            pass
    entities = store.get_entities(entity_type=entity_type)
    return {
        "entities": [e.model_dump() for e in entities],
        "count": len(entities),
    }


@router.post("/entities")
async def add_entity(req: CreateEntityRequest):
    try:
        entity_type = EntityType(req.type)
    except ValueError:
        return {"error": f"Invalid type: {req.type}. Use 'company' or 'drug'"}, 400

    entity = TrackedEntity(name=req.name, type=entity_type)
    store.add_entity(entity)
    return {"message": "Entity added", "entity": entity.model_dump()}


@router.get("/entities/{entity_id}")
async def get_entity(entity_id: str):
    entity = store.get_entity_by_id(entity_id)
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    return entity.model_dump()


@router.get("/entities/{entity_id}/analysis")
async def get_entity_analysis(entity_id: str):
    """Return an analysis report for a single tracked entity."""
    entity = store.get_entity_by_id(entity_id)
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")

    events = store.get_events_for_entity(entity.name, limit=100)

    # Sentiment breakdown
    sentiment_counts = Counter(e.sentiment.value for e in events)
    sentiment_breakdown = {
        "positive": sentiment_counts.get("positive", 0),
        "negative": sentiment_counts.get("negative", 0),
        "neutral": sentiment_counts.get("neutral", 0),
    }

    # Event type breakdown
    event_type_counts = Counter(e.event_type.value for e in events)

    # Source breakdown
    source_counts = Counter(e.source.value for e in events)

    # Timeline – events grouped by date
    timeline: dict[str, int] = {}
    for e in events:
        day = e.created_at.strftime("%Y-%m-%d")
        timeline[day] = timeline.get(day, 0) + 1
    timeline_sorted = [{"date": k, "count": v} for k, v in sorted(timeline.items())]

    # Related entities that co-occur with this entity
    co_entities: Counter = Counter()
    for e in events:
        for ent in e.entities:
            if ent.name.lower() != entity.name.lower():
                co_entities[ent.name] += 1
    related_entities = [
        {"name": name, "count": count}
        for name, count in co_entities.most_common(10)
    ]

    # Recent events (top 20)
    recent_events = [e.model_dump() for e in events[:20]]

    return {
        "entity": entity.model_dump(),
        "total_events": len(events),
        "sentiment_breakdown": sentiment_breakdown,
        "event_type_breakdown": dict(event_type_counts),
        "source_breakdown": dict(source_counts),
        "timeline": timeline_sorted,
        "related_entities": related_entities,
        "recent_events": recent_events,
    }
