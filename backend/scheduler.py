"""Scheduler — periodic polling of data sources."""

import logging
import asyncio
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from config import settings
from services.fda_monitor import poll_fda
from services.news_crawler import poll_news
from services.clinical_trials import poll_clinical_trials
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


def start_scheduler():
    """Start the background scheduler with configured intervals."""
    scheduler.add_job(
        poll_fda_job,
        IntervalTrigger(seconds=settings.fda_poll_interval),
        id="fda_poll",
        name="FDA Monitor",
        replace_existing=True,
    )

    scheduler.add_job(
        poll_news_job,
        IntervalTrigger(seconds=settings.news_poll_interval),
        id="news_poll",
        name="News Crawler",
        replace_existing=True,
    )

    scheduler.add_job(
        poll_clinical_trials_job,
        IntervalTrigger(seconds=settings.clinical_trials_poll_interval),
        id="clinical_trials_poll",
        name="Clinical Trials Monitor",
        replace_existing=True,
    )

    scheduler.start()
    logger.info("Scheduler started with intervals: "
                f"FDA={settings.fda_poll_interval}s, "
                f"News={settings.news_poll_interval}s, "
                f"ClinicalTrials={settings.clinical_trials_poll_interval}s")


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        logger.info("Scheduler stopped")
