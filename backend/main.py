"""Synapse — Always-On Pharma Market Intelligence Backend."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routes import events, alerts, entities, sources, briefs
from ws_manager import ws_manager
from scheduler import start_scheduler, stop_scheduler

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


# Health check
@app.get("/")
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
