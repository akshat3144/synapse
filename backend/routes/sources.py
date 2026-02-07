"""Source status routes."""

from fastapi import APIRouter
from store import store

router = APIRouter(prefix="/api/v1", tags=["sources"])


@router.get("/sources/status")
async def get_source_status():
    sources = store.get_sources()
    return {
        "sources": [s.model_dump() for s in sources],
    }
