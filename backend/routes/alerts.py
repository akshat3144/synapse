"""Alert routes — list, create rules, dismiss."""

from fastapi import APIRouter, Query
from pydantic import BaseModel
from typing import List, Optional

from models import Alert, AlertRule, AlertSeverity, EventType
from store import store

router = APIRouter(prefix="/api/v1", tags=["alerts"])


class CreateAlertRuleRequest(BaseModel):
    keyword: str
    event_types: List[str] = []
    severity_threshold: str = "medium"
    notify_email: bool = False
    notify_inapp: bool = True


@router.get("/alerts")
async def list_alerts():
    alerts = store.get_alerts()
    rules = store.get_alert_rules()
    return {
        "alerts": [a.model_dump() for a in alerts],
        "rules": [r.model_dump() for r in rules],
    }


@router.post("/alerts/rules")
async def create_alert_rule(req: CreateAlertRuleRequest):
    event_types = []
    for et in req.event_types:
        try:
            event_types.append(EventType(et))
        except ValueError:
            pass

    try:
        severity = AlertSeverity(req.severity_threshold)
    except ValueError:
        severity = AlertSeverity.MEDIUM

    rule = AlertRule(
        keyword=req.keyword,
        event_types=event_types,
        severity_threshold=severity,
        notify_email=req.notify_email,
        notify_inapp=req.notify_inapp,
    )
    store.add_alert_rule(rule)
    return {"message": "Rule created", "rule": rule.model_dump()}


@router.patch("/alerts/{alert_id}/dismiss")
async def dismiss_alert(alert_id: str):
    success = store.dismiss_alert(alert_id)
    if not success:
        return {"error": "Alert not found"}, 404
    return {"message": "Alert dismissed"}
