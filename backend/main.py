"""Synapse — Always-On Pharma Market Intelligence Backend."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routes import events, alerts, entities, sources, briefs
from ws_manager import ws_manager
from scheduler import start_scheduler, stop_scheduler, initial_poll

# Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(name)-20s | %(levelname)-7s | %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("synapse")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown hooks."""
    logger.info("=" * 50)
    logger.info("  SYNAPSE — Always on. Always ahead.")
    logger.info("=" * 50)
    start_scheduler()
    # Run an immediate poll so events are available right away
    import asyncio
    asyncio.create_task(initial_poll())
    yield
    stop_scheduler()
    logger.info("Synapse shutdown complete.")


app = FastAPI(
    title="Synapse",
    description="Always-On Pharma Market Intelligence API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(events.router)
app.include_router(alerts.router)
app.include_router(entities.router)
app.include_router(sources.router)
app.include_router(briefs.router)


# WebSocket endpoint
@app.websocket("/ws/feed")
async def websocket_feed(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            # Keep connection alive, listen for pings
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text('{"type":"pong"}')
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)


# Health check (GET + HEAD for Render port detection)
@app.get("/")
@app.head("/")
async def root():
    return {
        "name": "Synapse",
        "tagline": "Always on. Always ahead.",
        "version": "1.0.0",
        "status": "operational",
    }


@app.get("/health")
async def health():
    from store import store
    return {
        "status": "healthy",
        "events_count": len(store.events),
        "active_connections": len(ws_manager.active_connections),
    }


@app.get("/api/v1/diagnostics")
async def diagnostics():
    """Show API key status, source poll times, and scheduler jobs."""
    from store import store
    from scheduler import scheduler as _sched

    sources = store.get_sources()
    source_info = []
    for s in sources:
        source_info.append({
            "name": s.name,
            "status": s.status,
            "last_fetch": s.last_fetch.isoformat() if s.last_fetch else None,
            "events_fetched": s.events_fetched,
        })

    jobs = []
    for job in _sched.get_jobs():
        jobs.append({
            "id": job.id,
            "name": job.name,
            "next_run": job.next_run_time.isoformat() if job.next_run_time else None,
        })

    return {
        "api_keys": {
            "news_api_key": "set" if settings.news_api_key else "MISSING",
            "groq_api_key": "set" if settings.groq_api_key else "MISSING",
            "supabase_url": "set" if settings.supabase_url else "MISSING",
            "supabase_key": "set" if settings.supabase_key else "MISSING",
        },
        "sources": source_info,
        "scheduler_jobs": jobs,
        "events_count": len(store.events),
        "ws_connections": len(ws_manager.active_connections),
    }


@app.post("/api/v1/poll-now")
async def poll_now():
    """Trigger all source polls immediately (in parallel)."""
    import asyncio
    from scheduler import poll_fda_job, poll_news_job, poll_clinical_trials_job, poll_labels_job

    async def _safe(name, fn):
        try:
            await fn()
            return name, "ok"
        except Exception as e:
            return name, f"error: {e}"

    tasks = [
        _safe("fda", poll_fda_job),
        _safe("news", poll_news_job),
        _safe("clinical_trials", poll_clinical_trials_job),
        _safe("labels", poll_labels_job),
    ]
    done = await asyncio.gather(*tasks)
    results = dict(done)

    from store import store
    return {"polled": results, "events_count": len(store.events)}


if __name__ == "__main__":
    import uvicorn
    import os

    # Read from environment variables (Render sets PORT dynamically)
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    debug = os.getenv("DEBUG", "false").lower() == "true"

    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=debug,
        log_level="info",
    )
