"""In-memory data store for hackathon MVP."""

from typing import List, Dict, Optional
from datetime import datetime, timedelta
from models import (
    Event, Alert, AlertRule, TrackedEntity, SourceStatus,
    EventType, SourceType, Sentiment, EntityType, Entity,
    AlertSeverity, MarketingBrief, SignalCluster
)


class DataStore:
    """Simple in-memory store. Replace with PostgreSQL/Supabase in production."""

    def __init__(self):
        self.events: List[Event] = []
        self.alerts: List[Alert] = []
        self.alert_rules: List[AlertRule] = []
        self.entities: List[TrackedEntity] = []
        self.sources: List[SourceStatus] = []
        self.briefs: List[MarketingBrief] = []
        self.clusters: List[SignalCluster] = []
        self._init_sources()
        self._init_seed_entities()
        self._init_seed_data()

    def _init_sources(self):
        self.sources = [
            SourceStatus(name="openFDA", source_type=SourceType.FDA),
            SourceStatus(name="NewsAPI", source_type=SourceType.NEWS),
            SourceStatus(name="ClinicalTrials.gov", source_type=SourceType.CLINICAL_TRIALS),
            SourceStatus(name="SEC EDGAR", source_type=SourceType.SEC, active=False, status="disabled"),
            SourceStatus(name="PR Newswire", source_type=SourceType.PR, active=False, status="disabled"),
        ]

    def _init_seed_entities(self):
        companies = ["Pfizer", "Novo Nordisk", "Eli Lilly", "AbbVie", "Merck",
                      "Johnson & Johnson", "GSK", "Roche", "AstraZeneca", "Novartis"]
        drugs = ["Ozempic", "Humira", "Keytruda", "Dupixent", "Metformin",
                 "Abrysvo", "Eliquis", "Jardiance", "Entresto", "Paxlovid"]

        for name in companies:
            self.entities.append(TrackedEntity(name=name, type=EntityType.COMPANY))
        for name in drugs:
            self.entities.append(TrackedEntity(name=name, type=EntityType.DRUG))

    def _init_seed_data(self):
        """Seed with realistic pharma events for demo."""
        now = datetime.utcnow()
        seed_events = [
            Event(
                id="evt_seed_001",
                title="FDA Approves Pfizer's New RSV Vaccine for Elderly Patients",
                summary="The U.S. FDA granted approval to Pfizer's respiratory syncytial virus vaccine Abrysvo for adults aged 60+. This marks the second RSV vaccine approved this year, intensifying competition with GSK's Arexvy.",
                event_type=EventType.APPROVAL,
                source=SourceType.FDA,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Pfizer", type=EntityType.COMPANY), Entity(name="Abrysvo", type=EntityType.DRUG), Entity(name="GSK", type=EntityType.COMPANY)],
                relevance_score=0.97,
                url="https://www.fda.gov/news-events/press-announcements",
                created_at=now - timedelta(minutes=15)
            ),
            Event(
                id="evt_seed_002",
                title="Voluntary Recall: Batch Contamination Found in Generic Metformin",
                summary="A major generic manufacturer issued a voluntary recall of 3 batches of metformin 500mg tablets due to NDMA levels exceeding acceptable limits. Approximately 50,000 bottles are affected across the United States.",
                event_type=EventType.RECALL,
                source=SourceType.FDA,
                sentiment=Sentiment.NEGATIVE,
                entities=[Entity(name="Metformin", type=EntityType.DRUG)],
                relevance_score=0.93,
                url="https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts",
                created_at=now - timedelta(minutes=45)
            ),
            Event(
                id="evt_seed_003",
                title="Novo Nordisk Ozempic Sales Surge 52% in Q4 Earnings",
                summary="Novo Nordisk reported a 52% increase in Ozempic revenue for Q4, driven by surging demand for GLP-1 receptor agonists. The company also announced expanded manufacturing capacity to address ongoing supply constraints.",
                event_type=EventType.NEWS,
                source=SourceType.NEWS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Novo Nordisk", type=EntityType.COMPANY), Entity(name="Ozempic", type=EntityType.DRUG)],
                relevance_score=0.91,
                url="https://newsapi.org",
                created_at=now - timedelta(hours=1)
            ),
            Event(
                id="evt_seed_004",
                title="Eli Lilly and AstraZeneca Announce Oncology Partnership",
                summary="Eli Lilly and AstraZeneca have entered a strategic partnership to co-develop a novel combination therapy for non-small cell lung cancer. The deal is valued at up to $2.1 billion including milestones.",
                event_type=EventType.PARTNERSHIP,
                source=SourceType.NEWS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Eli Lilly", type=EntityType.COMPANY), Entity(name="AstraZeneca", type=EntityType.COMPANY)],
                relevance_score=0.89,
                url="https://newsapi.org",
                created_at=now - timedelta(hours=2)
            ),
            Event(
                id="evt_seed_005",
                title="Phase 3 Trial Results: Keytruda Shows Promise in Bladder Cancer",
                summary="Merck announced positive Phase 3 results for Keytruda (pembrolizumab) in advanced urothelial carcinoma. The trial met its primary endpoint with statistically significant improvement in overall survival.",
                event_type=EventType.CLINICAL_TRIAL,
                source=SourceType.CLINICAL_TRIALS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Merck", type=EntityType.COMPANY), Entity(name="Keytruda", type=EntityType.DRUG)],
                relevance_score=0.94,
                url="https://clinicaltrials.gov",
                created_at=now - timedelta(hours=3)
            ),
            Event(
                id="evt_seed_006",
                title="AbbVie Faces Patent Lawsuit Over Humira Biosimilars",
                summary="AbbVie has filed patent infringement lawsuits against two biosimilar manufacturers seeking to market copies of Humira (adalimumab). The case could impact the $20B+ biosimilar market.",
                event_type=EventType.LAWSUIT,
                source=SourceType.NEWS,
                sentiment=Sentiment.NEGATIVE,
                entities=[Entity(name="AbbVie", type=EntityType.COMPANY), Entity(name="Humira", type=EntityType.DRUG)],
                relevance_score=0.86,
                url="https://newsapi.org",
                created_at=now - timedelta(hours=4)
            ),
            Event(
                id="evt_seed_007",
                title="Johnson & Johnson Launches New Immunology Drug in EU Markets",
                summary="Johnson & Johnson has received EMA approval and launched its novel immunology therapy across European markets. The drug targets moderate-to-severe plaque psoriasis in adults.",
                event_type=EventType.LAUNCH,
                source=SourceType.NEWS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Johnson & Johnson", type=EntityType.COMPANY)],
                relevance_score=0.88,
                url="https://newsapi.org",
                created_at=now - timedelta(hours=5)
            ),
            Event(
                id="evt_seed_008",
                title="FDA Issues Safety Warning for Eliquis Drug Interactions",
                summary="The FDA has issued an updated safety communication regarding potential drug interactions between Eliquis (apixaban) and certain antifungal medications. Healthcare providers are advised to review co-prescriptions.",
                event_type=EventType.RECALL,
                source=SourceType.FDA,
                sentiment=Sentiment.NEGATIVE,
                entities=[Entity(name="Eliquis", type=EntityType.DRUG), Entity(name="Pfizer", type=EntityType.COMPANY)],
                relevance_score=0.90,
                url="https://www.fda.gov/safety",
                created_at=now - timedelta(hours=6)
            ),
            Event(
                id="evt_seed_009",
                title="Roche Invests $3.1B in AI-Driven Drug Discovery Platform",
                summary="Roche announced a $3.1 billion investment in an AI-powered drug discovery platform, aiming to accelerate candidate identification by 40%. The initiative partners with three leading AI biotech startups.",
                event_type=EventType.NEWS,
                source=SourceType.NEWS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Roche", type=EntityType.COMPANY)],
                relevance_score=0.85,
                url="https://newsapi.org",
                created_at=now - timedelta(hours=7)
            ),
            Event(
                id="evt_seed_010",
                title="Novartis Entresto Approved for Expanded Heart Failure Indication",
                summary="The FDA has approved Novartis's Entresto (sacubitril/valsartan) for an expanded indication covering a broader range of heart failure patients, including those with preserved ejection fraction.",
                event_type=EventType.APPROVAL,
                source=SourceType.FDA,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Novartis", type=EntityType.COMPANY), Entity(name="Entresto", type=EntityType.DRUG)],
                relevance_score=0.95,
                url="https://www.fda.gov/news-events/press-announcements",
                created_at=now - timedelta(hours=8)
            ),
            Event(
                id="evt_seed_011",
                title="Dupixent Phase 3 Success in Chronic Rhinosinusitis with Nasal Polyps",
                summary="Regeneron and Sanofi reported positive Phase 3 results for Dupixent (dupilumab) in chronic rhinosinusitis with nasal polyps, showing significant reduction in polyp size and improved symptoms.",
                event_type=EventType.CLINICAL_TRIAL,
                source=SourceType.CLINICAL_TRIALS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Dupixent", type=EntityType.DRUG)],
                relevance_score=0.87,
                url="https://clinicaltrials.gov",
                created_at=now - timedelta(hours=10)
            ),
            Event(
                id="evt_seed_012",
                title="GSK Recalls Batch of Pediatric Vaccines Due to Potency Concerns",
                summary="GSK has voluntarily recalled a batch of pediatric vaccines after quality testing revealed potency levels below specification. No adverse events have been reported and replacement doses are available.",
                event_type=EventType.RECALL,
                source=SourceType.FDA,
                sentiment=Sentiment.NEGATIVE,
                entities=[Entity(name="GSK", type=EntityType.COMPANY)],
                relevance_score=0.92,
                url="https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts",
                created_at=now - timedelta(hours=12)
            ),
            Event(
                id="evt_seed_013",
                title="Eli Lilly's GLP-1 Drug Jardiance Shows Weight Loss Benefits",
                summary="New clinical data shows Eli Lilly's Jardiance (empagliflozin) demonstrates significant weight loss benefits beyond its primary diabetes indication, potentially expanding its market opportunity.",
                event_type=EventType.CLINICAL_TRIAL,
                source=SourceType.CLINICAL_TRIALS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Eli Lilly", type=EntityType.COMPANY), Entity(name="Jardiance", type=EntityType.DRUG)],
                relevance_score=0.88,
                url="https://clinicaltrials.gov",
                created_at=now - timedelta(hours=14)
            ),
            Event(
                id="evt_seed_014",
                title="Pfizer Paxlovid Gains Full FDA Approval for COVID-19 Treatment",
                summary="Pfizer's Paxlovid (nirmatrelvir/ritonavir) has been granted full FDA approval for the treatment of mild-to-moderate COVID-19 in adults at high risk of progression to severe disease.",
                event_type=EventType.APPROVAL,
                source=SourceType.FDA,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Pfizer", type=EntityType.COMPANY), Entity(name="Paxlovid", type=EntityType.DRUG)],
                relevance_score=0.96,
                url="https://www.fda.gov/news-events/press-announcements",
                created_at=now - timedelta(hours=18)
            ),
            Event(
                id="evt_seed_015",
                title="Merck and Moderna Announce Cancer Vaccine Collaboration Extension",
                summary="Merck and Moderna have extended their cancer vaccine collaboration, expanding development of personalized mRNA-based cancer vaccines. The partnership now covers five additional tumor types.",
                event_type=EventType.PARTNERSHIP,
                source=SourceType.NEWS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Merck", type=EntityType.COMPANY)],
                relevance_score=0.83,
                url="https://newsapi.org",
                created_at=now - timedelta(hours=20)
            ),
            Event(
                id="evt_seed_016",
                title="AstraZeneca Oncology Drug Fails Phase 3 in Ovarian Cancer",
                summary="AstraZeneca reported that its experimental oncology drug failed to meet the primary endpoint in a Phase 3 trial for platinum-resistant ovarian cancer. The company will evaluate next steps.",
                event_type=EventType.CLINICAL_TRIAL,
                source=SourceType.CLINICAL_TRIALS,
                sentiment=Sentiment.NEGATIVE,
                entities=[Entity(name="AstraZeneca", type=EntityType.COMPANY)],
                relevance_score=0.90,
                url="https://clinicaltrials.gov",
                created_at=now - timedelta(days=1)
            ),
            Event(
                id="evt_seed_017",
                title="Novo Nordisk Plans $6B Manufacturing Expansion for GLP-1 Drugs",
                summary="Novo Nordisk announced a $6 billion investment in new manufacturing facilities to meet surging global demand for Ozempic and Wegovy. Three new sites are planned across Denmark and the United States.",
                event_type=EventType.NEWS,
                source=SourceType.NEWS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Novo Nordisk", type=EntityType.COMPANY), Entity(name="Ozempic", type=EntityType.DRUG)],
                relevance_score=0.87,
                url="https://newsapi.org",
                created_at=now - timedelta(days=1, hours=3)
            ),
            Event(
                id="evt_seed_018",
                title="FDA Approves New Biosimilar to AbbVie's Humira",
                summary="The FDA has approved a new biosimilar to AbbVie's Humira (adalimumab), marking the tenth biosimilar reference product approved. The new entrant is expected to further drive down prices in the autoimmune market.",
                event_type=EventType.APPROVAL,
                source=SourceType.FDA,
                sentiment=Sentiment.NEUTRAL,
                entities=[Entity(name="AbbVie", type=EntityType.COMPANY), Entity(name="Humira", type=EntityType.DRUG)],
                relevance_score=0.91,
                url="https://www.fda.gov/news-events/press-announcements",
                created_at=now - timedelta(days=1, hours=8)
            ),
            Event(
                id="evt_seed_019",
                title="Johnson & Johnson Settles Talc Powder Lawsuit for $700M",
                summary="Johnson & Johnson has agreed to a $700 million settlement in the long-running talc powder litigation. The settlement resolves claims from multiple U.S. states regarding marketing practices.",
                event_type=EventType.LAWSUIT,
                source=SourceType.NEWS,
                sentiment=Sentiment.NEGATIVE,
                entities=[Entity(name="Johnson & Johnson", type=EntityType.COMPANY)],
                relevance_score=0.88,
                url="https://newsapi.org",
                created_at=now - timedelta(days=2)
            ),
            Event(
                id="evt_seed_020",
                title="Roche Launches Next-Gen Diagnostic Platform for Oncology",
                summary="Roche has launched a next-generation diagnostic platform that uses AI to identify cancer biomarkers with 95% accuracy. The platform is initially available in 12 countries with plans for global rollout.",
                event_type=EventType.LAUNCH,
                source=SourceType.NEWS,
                sentiment=Sentiment.POSITIVE,
                entities=[Entity(name="Roche", type=EntityType.COMPANY)],
                relevance_score=0.84,
                url="https://newsapi.org",
                created_at=now - timedelta(days=2, hours=5)
            ),
        ]
        self.events = seed_events

        # Seed alerts
        self.alerts = [
            Alert(id="alert_001", title="FDA Recall: Metformin contamination detected", severity=AlertSeverity.CRITICAL, event_id="evt_seed_002", created_at=now - timedelta(minutes=45)),
            Alert(id="alert_002", title="Eliquis safety warning issued by FDA", severity=AlertSeverity.HIGH, event_id="evt_seed_008", created_at=now - timedelta(hours=6)),
            Alert(id="alert_003", title="GSK pediatric vaccine recall", severity=AlertSeverity.HIGH, event_id="evt_seed_012", created_at=now - timedelta(hours=12)),
        ]

        # Seed alert rules
        self.alert_rules = [
            AlertRule(id="rule_001", keyword="recall", event_types=[EventType.RECALL], severity_threshold=AlertSeverity.HIGH, notify_inapp=True),
            AlertRule(id="rule_002", keyword="Pfizer", event_types=[EventType.APPROVAL, EventType.RECALL, EventType.LAUNCH], severity_threshold=AlertSeverity.MEDIUM, notify_inapp=True),
            AlertRule(id="rule_003", keyword="Ozempic", event_types=[], severity_threshold=AlertSeverity.LOW, notify_inapp=True, notify_email=True),
        ]

    # --- Events ---

    def add_event(self, event: Event):
        self.events.insert(0, event)
        self._check_alert_rules(event)
        self._update_entity_mentions(event)

    def get_events(self, event_type=None, source=None, sentiment=None, limit=20, offset=0):
        filtered = self.events
        if event_type:
            filtered = [e for e in filtered if e.event_type == event_type]
        if source:
            filtered = [e for e in filtered if e.source == source]
        if sentiment:
            filtered = [e for e in filtered if e.sentiment == sentiment]
        return filtered[offset:offset + limit]

    def get_event_by_id(self, event_id: str):
        for e in self.events:
            if e.id == event_id:
                return e
        return None

    # --- Alerts ---

    def add_alert(self, alert: Alert):
        self.alerts.insert(0, alert)

    def get_alerts(self, include_dismissed=False):
        if include_dismissed:
            return self.alerts
        return [a for a in self.alerts if not a.dismissed]

    def dismiss_alert(self, alert_id: str):
        for a in self.alerts:
            if a.id == alert_id:
                a.dismissed = True
                return True
        return False

    def add_alert_rule(self, rule: AlertRule):
        self.alert_rules.append(rule)

    def get_alert_rules(self):
        return self.alert_rules

    # --- Entities ---

    def add_entity(self, entity: TrackedEntity):
        self.entities.append(entity)

    def get_entities(self, entity_type=None):
        if entity_type:
            return [e for e in self.entities if e.type == entity_type]
        return self.entities

    # --- Sources ---

    def get_sources(self):
        return self.sources

    def update_source(self, source_type: SourceType, **kwargs):
        for s in self.sources:
            if s.source_type == source_type:
                for k, v in kwargs.items():
                    setattr(s, k, v)
                return

    # --- Stats ---

    def get_stats(self):
        from datetime import date
        today = date.today()
        today_events = [e for e in self.events if e.created_at.date() == today]
        active_alerts = [a for a in self.alerts if not a.dismissed]
        active_sources = [s for s in self.sources if s.active]

        # 7-day trend
        trend = []
        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            count = len([e for e in self.events if e.created_at.date() == d])
            trend.append(count)

        return {
            "events_today": len(today_events),
            "active_alerts": len(active_alerts),
            "sources_monitored": len(active_sources),
            "avg_response_time": "< 60s",
            "events_trend": trend,
        }

    # --- Briefs ---

    def add_brief(self, brief: MarketingBrief):
        self.briefs.insert(0, brief)

    def get_briefs(self, limit: int = 20) -> List[MarketingBrief]:
        return self.briefs[:limit]

    def get_brief_by_id(self, brief_id: str) -> Optional[MarketingBrief]:
        for b in self.briefs:
            if b.id == brief_id:
                return b
        return None

    # --- Internal ---

    def _check_alert_rules(self, event: Event):
        for rule in self.alert_rules:
            if not rule.active:
                continue
            keyword_match = rule.keyword.lower() in event.title.lower() or rule.keyword.lower() in event.summary.lower()
            type_match = not rule.event_types or event.event_type in rule.event_types
            if keyword_match and type_match:
                alert = Alert(
                    title=f"Alert: {event.title}",
                    severity=rule.severity_threshold,
                    event_id=event.id,
                )
                self.add_alert(alert)

    def _update_entity_mentions(self, event: Event):
        for event_entity in event.entities:
            for tracked in self.entities:
                if tracked.name.lower() == event_entity.name.lower():
                    tracked.event_count += 1
                    tracked.last_mentioned = event.created_at
                    break


# Global singleton
store = DataStore()
