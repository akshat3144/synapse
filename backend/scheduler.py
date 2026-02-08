"""Scheduler — periodic polling of data sources."""

import logging
import asyncio
from datetime import datetime, timezone
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from config import settings
from services.fda_monitor import poll_fda
from services.news_crawler import poll_news
from services.clinical_trials import poll_clinical_trials
from services.label_monitor import poll_labels
from services.brief_generator import agentic_scan
from ws_manager import ws_manager
from store import store

logger = logging.getLogger("synapse.scheduler")

scheduler = AsyncIOScheduler()

_previous_event_count = 0


async def _poll_and_broadcast(poll_fn, source_name: str):
    """Generic wrapper: poll a source, then broadcast new events via WS."""
    global _previous_event_count
    before_count = len(store.events)

    try:
        await poll_fn()
    except Exception as e:
        logger.error(f"Error polling {source_name}: {e}")
        return

    after_count = len(store.events)
    new_events = after_count - before_count

    if new_events > 0:
        # Broadcast the newest events
        for event in store.events[:new_events]:
            await ws_manager.broadcast_event(event)
        logger.info(f"Broadcast {new_events} new events from {source_name}")


async def poll_fda_job():
    await _poll_and_broadcast(poll_fda, "FDA")


async def poll_news_job():
    await _poll_and_broadcast(poll_news, "NewsAPI")


async def poll_clinical_trials_job():
    await _poll_and_broadcast(poll_clinical_trials, "ClinicalTrials.gov")


async def poll_labels_job():
    await _poll_and_broadcast(poll_labels, "FDA Labels")


async def agentic_scan_job():
    """Agentic scan: detect signal clusters and auto-generate marketing briefs."""
    try:
        count = await agentic_scan()
        if count > 0:
            logger.info(f"\U0001f916 Agentic scan produced {count} new briefs")
    except Exception as e:
        logger.error(f"Error in agentic scan: {e}")


async def initial_poll():
    """Run all source polls immediately on startup so data is available right away."""
    logger.info("Running initial poll of all sources...")

    async def _safe(name, fn):
        try:
            await fn()
            return name, "ok"
        except Exception as e:
            logger.error(f"Initial poll error for {name}: {e}")
            return name, f"error: {e}"

    results = await asyncio.gather(
        _safe("fda", poll_fda_job),
        _safe("news", poll_news_job),
        _safe("clinical_trials", poll_clinical_trials_job),
        _safe("labels", poll_labels_job),
    )
    for name, status in results:
        logger.info(f"  {name}: {status}")
    logger.info(f"Initial poll complete — store has {len(store.events)} events")


def start_scheduler():
    """Start the background scheduler with configured intervals."""
    # next_run_time=now ensures the FIRST poll fires immediately, not after
    # waiting a full interval. Subsequent polls follow the interval.
    _now = datetime.now()

    scheduler.add_job(
        poll_fda_job,
        IntervalTrigger(seconds=settings.fda_poll_interval),
        id="fda_poll",
        name="FDA Monitor",
        replace_existing=True,
        misfire_grace_time=60,
        next_run_time=_now,
    )

    scheduler.add_job(
        poll_news_job,
        IntervalTrigger(seconds=settings.news_poll_interval),
        id="news_poll",
        name="News Crawler",
        replace_existing=True,
        misfire_grace_time=60,
        next_run_time=_now,
    )

    scheduler.add_job(
        poll_clinical_trials_job,
        IntervalTrigger(seconds=settings.clinical_trials_poll_interval),
        id="clinical_trials_poll",
        name="Clinical Trials Monitor",
        replace_existing=True,
        misfire_grace_time=60,
        next_run_time=_now,
    )

    scheduler.add_job(
        poll_labels_job,
        IntervalTrigger(seconds=settings.fda_poll_interval),
        id="label_poll",
        name="FDA Label Monitor",
        replace_existing=True,
        misfire_grace_time=60,
        next_run_time=_now,
    )

    scheduler.add_job(
        agentic_scan_job,
        IntervalTrigger(seconds=1200),  # Every 20 minutes
        id="agentic_scan",
        name="Agentic Brief Generator",
        replace_existing=True,
        misfire_grace_time=120,
    )

    scheduler.start()
    logger.info("Scheduler started with intervals: "
                f"FDA={settings.fda_poll_interval}s, "
                f"News={settings.news_poll_interval}s, "
                f"ClinicalTrials={settings.clinical_trials_poll_interval}s, "
                f"Labels={settings.fda_poll_interval}s, "
                f"AgenticScan=1200s")


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        logger.info("Scheduler stopped")
