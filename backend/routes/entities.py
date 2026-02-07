"""Entity routes — list and add tracked entities."""

from fastapi import APIRouter, Query
from pydantic import BaseModel

from models import TrackedEntity, EntityType
from store import store

router = APIRouter(prefix="/api/v1", tags=["entities"])


class CreateEntityRequest(BaseModel):
    name: str
    type: str  # "company" or "drug"


@router.get("/entities")
async def list_entities(type: str = None):
    entity_type = None
    if type:
        try:
            entity_type = EntityType(type)
        except ValueError:
            pass
    entities = store.get_entities(entity_type=entity_type)
    return {
        "entities": [e.model_dump() for e in entities],
        "count": len(entities),
    }


@router.post("/entities")
async def add_entity(req: CreateEntityRequest):
    try:
        entity_type = EntityType(req.type)
    except ValueError:
        return {"error": f"Invalid type: {req.type}. Use 'company' or 'drug'"}, 400

    entity = TrackedEntity(name=req.name, type=entity_type)
    store.add_entity(entity)
    return {"message": "Entity added", "entity": entity.model_dump()}
