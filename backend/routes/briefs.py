"""Brief routes — list, get, generate marketing briefs."""

from fastapi import APIRouter, Query
from pydantic import BaseModel
from typing import List, Optional

from store import store
from services.brief_generator import (
    generate_brief_from_events,
    detect_signal_clusters,
    agentic_scan,
)

router = APIRouter(prefix="/api/v1", tags=["briefs"])


class GenerateBriefRequest(BaseModel):
    event_ids: List[str] = []
    prompt: str = ""


@router.get("/briefs")
async def list_briefs(limit: int = Query(20, ge=1, le=50)):
    """List all generated marketing briefs."""
    briefs = store.get_briefs(limit=limit)
    return {
        "briefs": [b.model_dump() for b in briefs],
        "count": len(briefs),
    }


@router.get("/briefs/{brief_id}")
async def get_brief(brief_id: str):
    """Get a specific marketing brief by ID."""
    brief = store.get_brief_by_id(brief_id)
    if not brief:
        return {"error": "Brief not found"}, 404
    return brief.model_dump()


@router.post("/briefs/generate")
async def generate_brief(req: GenerateBriefRequest):
    """Manually generate a marketing brief from selected events."""
    if not req.event_ids:
        # If no events specified, use the most recent cluster
        clusters = detect_signal_clusters(hours=24, min_signals=2)
        if clusters:
            # Use top cluster's events
            req.event_ids = clusters[0].event_ids
        else:
            # Use the 5 most recent events
            req.event_ids = [e.id for e in store.events[:5]]

    brief = await generate_brief_from_events(req.event_ids, req.prompt)
    store.add_brief(brief)

    return {
        "message": "Brief generated successfully",
        "brief": brief.model_dump(),
    }


@router.post("/briefs/scan")
async def trigger_scan():
    """Manually trigger an agentic scan for signal clusters."""
    count = await agentic_scan()
    return {
        "message": f"Agentic scan complete: {count} briefs generated",
        "briefs_generated": count,
        "total_briefs": len(store.get_briefs()),
    }


@router.get("/clusters")
async def list_clusters():
    """List detected signal clusters."""
    clusters = detect_signal_clusters(hours=24, min_signals=2)
    return {
        "clusters": [c.model_dump() for c in clusters],
        "count": len(clusters),
    }
