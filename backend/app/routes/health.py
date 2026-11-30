from flask import Blueprint, current_app, jsonify
from app.extensions import db_manager

health_bp = Blueprint("health", __name__)


@health_bp.route("/api/health", methods=["GET"])
def health_check():
    db_ok = db_manager.is_connected()
    ai_configured = bool(current_app.config.get("AI_API_KEY"))
    return jsonify({
        "status": "ok" if db_ok else "degraded",
        "service": "ScopeGuard Lite API",
        "database": "connected" if db_ok else "disconnected",
        "ai_mode": "live_ai" if ai_configured else "demo",
    }), 200
