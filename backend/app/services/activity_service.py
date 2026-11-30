import logging
from typing import Any
from bson import ObjectId
from pymongo.errors import PyMongoError
from app.extensions import db_manager
from app.utils.security import utc_now

logger = logging.getLogger(__name__)


def log_activity(owner_id: ObjectId, action: str, resource_id: ObjectId | str | None = None, details: str = "") -> None:
    """Persist an audit activity entry in MongoDB without failing the main request."""
    if db_manager.db is None:
        return
    try:
        db_manager.db.activity_logs.insert_one({
            "owner_id": owner_id,
            "action": action,
            "resource_id": str(resource_id) if resource_id is not None else "",
            "details": details[:300],
            "created_at": utc_now(),
        })
    except PyMongoError as exc:
        logger.warning("Failed to record activity log (%s).", type(exc).__name__)


def serialize_activity(doc: dict[str, Any]) -> dict[str, Any]:
    created_at = doc.get("created_at")
    return {
        "id": str(doc["_id"]),
        "action": doc.get("action", ""),
        "resource_id": doc.get("resource_id", ""),
        "details": doc.get("details", ""),
        "created_at": created_at.isoformat() if created_at else "",
    }
