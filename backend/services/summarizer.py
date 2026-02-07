"""LLM Summarizer — uses Groq (Llama 3.3 70B) to summarize and classify events."""

import logging
import json
from typing import Optional

from groq import AsyncGroq
from config import settings
from models import Event, EventType, Sentiment

logger = logging.getLogger("synapse.summarizer")

client: Optional[AsyncGroq] = None


def _get_client() -> Optional[AsyncGroq]:
    global client
    if client is None and settings.groq_api_key:
        client = AsyncGroq(api_key=settings.groq_api_key)
    return client


SYSTEM_PROMPT = """You are Synapse, a pharma market intelligence AI. Analyze the given event data and produce:
1. A clear, concise 2-3 sentence summary suitable for pharma executives
2. Event classification (approval, recall, launch, partnership, lawsuit, clinical_trial, news)
3. Sentiment (positive, negative, neutral)

Respond in JSON format:
{
  "summary": "...",
  "event_type": "...",
  "sentiment": "...",
  "relevance_score": 0.0-1.0
}"""


async def summarize_event(title: str, raw_text: str) -> dict:
    """Summarize and classify a pharma event using GPT."""
    ai = _get_client()
    if not ai:
        logger.warning("OpenAI client not configured, returning raw text")
        return {
            "summary": raw_text[:300] if raw_text else title,
            "event_type": "news",
            "sentiment": "neutral",
            "relevance_score": 0.5,
        }

    try:
        response = await ai.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": f"Title: {title}\n\nContent: {raw_text[:2000]}"}
            ],
            response_format={"type": "json_object"},
            temperature=0.3,
            max_tokens=300,
        )

        result = json.loads(response.choices[0].message.content)
        return {
            "summary": result.get("summary", raw_text[:300]),
            "event_type": result.get("event_type", "news"),
            "sentiment": result.get("sentiment", "neutral"),
            "relevance_score": float(result.get("relevance_score", 0.5)),
        }

    except Exception as e:
        logger.error(f"LLM summarization error: {e}")
        return {
            "summary": raw_text[:300] if raw_text else title,
            "event_type": "news",
            "sentiment": "neutral",
            "relevance_score": 0.5,
        }


async def semantic_search_rerank(query: str, events: list, top_k: int = 20) -> list:
    """Use LLM to rerank events by relevance to query. Fallback to keyword match."""
    ai = _get_client()

    # Keyword fallback
    query_lower = query.lower()
    scored = []
    for event in events:
        text = f"{event.title} {event.summary}".lower()
        entity_names = " ".join(e.name.lower() for e in event.entities)
        full_text = f"{text} {entity_names}"

        # Simple keyword scoring
        words = query_lower.split()
        score = sum(1 for w in words if w in full_text) / max(len(words), 1)
        if score > 0:
            scored.append((event, score))

    scored.sort(key=lambda x: x[1], reverse=True)
    results = [e for e, s in scored[:top_k]]

    # If no keyword matches, return most recent
    if not results:
        results = sorted(events, key=lambda e: e.created_at, reverse=True)[:top_k]

    return results
