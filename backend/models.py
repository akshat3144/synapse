from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone
from enum import Enum
import uuid


class EventType(str, Enum):
    APPROVAL = "approval"
    RECALL = "recall"
    LAUNCH = "launch"
    PARTNERSHIP = "partnership"
    LAWSUIT = "lawsuit"
    CLINICAL_TRIAL = "clinical_trial"
    LABEL_CHANGE = "label_change"
    NEWS = "news"


class SourceType(str, Enum):
    FDA = "fda"
    NEWS = "news"
    CLINICAL_TRIALS = "clinical_trials"
    SEC = "sec"
    PR = "press_release"


class Sentiment(str, Enum):
    POSITIVE = "positive"
    NEGATIVE = "negative"
    NEUTRAL = "neutral"


class EntityType(str, Enum):
    COMPANY = "company"
    DRUG = "drug"
    DISEASE = "disease"


class AlertSeverity(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


# --- Entity ---

class Entity(BaseModel):
    name: str
    type: EntityType


class TrackedEntity(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4())[:8])
    name: str
    type: EntityType
    event_count: int = 0
    sentiment: Sentiment = Sentiment.NEUTRAL
    last_mentioned: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# --- Event ---

class Event(BaseModel):
    id: str = Field(default_factory=lambda: f"evt_{uuid.uuid4().hex[:8]}")
    title: str
    summary: str
    event_type: EventType
    source: SourceType
    sentiment: Sentiment = Sentiment.NEUTRAL
    entities: List[Entity] = []
    relevance_score: float = 0.5
    url: str = ""
    raw_data: Optional[dict] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# --- Alert ---

class Alert(BaseModel):
    id: str = Field(default_factory=lambda: f"alert_{uuid.uuid4().hex[:6]}")
    title: str
    severity: AlertSeverity = AlertSeverity.MEDIUM
    event_id: Optional[str] = None
    dismissed: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AlertRule(BaseModel):
    id: str = Field(default_factory=lambda: f"rule_{uuid.uuid4().hex[:6]}")
    keyword: str
    event_types: List[EventType] = []
    severity_threshold: AlertSeverity = AlertSeverity.MEDIUM
    notify_email: bool = False
    notify_inapp: bool = True
    active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# --- Stats ---

class Stats(BaseModel):
    events_today: int = 0
    active_alerts: int = 0
    sources_monitored: int = 5
    avg_response_time: str = "< 60s"
    events_trend: List[int] = []


# --- Trends ---

class TrendPoint(BaseModel):
    date: str
    count: int
    approvals: int = 0
    recalls: int = 0
    launches: int = 0
    partnerships: int = 0
    news: int = 0


class SentimentPoint(BaseModel):
    date: str
    positive: int = 0
    negative: int = 0
    neutral: int = 0


class EntityMention(BaseModel):
    name: str
    type: EntityType
    count: int


class TrendData(BaseModel):
    event_volume: List[TrendPoint] = []
    sentiment_trend: List[SentimentPoint] = []
    top_companies: List[EntityMention] = []
    top_drugs: List[EntityMention] = []
    event_type_distribution: dict = {}


# --- Source Status ---

class SourceStatus(BaseModel):
    name: str
    source_type: SourceType
    active: bool = True
    last_fetch: Optional[datetime] = None
    events_fetched: int = 0
    status: str = "connected"


# --- Signal Cluster ---

class SignalCluster(BaseModel):
    """A cluster of related signals detected by the agentic system."""
    id: str = Field(default_factory=lambda: f"cluster_{uuid.uuid4().hex[:8]}")
    theme: str
    event_ids: List[str] = []
    entity_names: List[str] = []
    signal_count: int = 0
    severity: AlertSeverity = AlertSeverity.MEDIUM
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# --- Marketing Brief ---

class BriefStatus(str, Enum):
    GENERATING = "generating"
    READY = "ready"
    ERROR = "error"


class MarketingBrief(BaseModel):
    """An AI-generated marketing brief based on clustered signals."""
    id: str = Field(default_factory=lambda: f"brief_{uuid.uuid4().hex[:8]}")
    title: str
    status: BriefStatus = BriefStatus.READY

    # Context
    trigger: str = ""  # What triggered this brief (auto/manual)
    cluster_id: Optional[str] = None
    source_event_ids: List[str] = []
    entity_names: List[str] = []

    # Brief content sections
    executive_summary: str = ""
    competitive_landscape: str = ""
    messaging_recommendations: str = ""
    gtm_implications: str = ""
    action_items: List[str] = []
    risk_assessment: str = ""

    # Metadata
    therapeutic_area: str = ""
    time_horizon: str = "immediate"  # immediate, short-term, long-term
    confidence_score: float = 0.0

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
