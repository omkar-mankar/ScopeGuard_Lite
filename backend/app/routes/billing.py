import hashlib
import hmac
from flask import Blueprint, current_app, jsonify, request
from app.extensions import db_manager
from app.models.schemas import parse_object_id
from app.services.activity_service import log_activity
from app.utils.security import utc_now

billing_bp = Blueprint("billing", __name__, url_prefix="/api/billing")


@billing_bp.route("/webhook", methods=["POST"])
def paddle_webhook():
    """Verify payment provider webhook signatures before updating entitlements."""
    webhook_secret = current_app.config.get("PADDLE_WEBHOOK_SECRET", "")
    if not webhook_secret:
        return jsonify({
            "error": "Payment webhook is not configured on this server."
        }), 503

    signature = request.headers.get("Paddle-Signature", "")
    raw_body = request.get_data()
    expected = hmac.new(webhook_secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()

    if not signature or not hmac.compare_digest(signature, expected):
        return jsonify({"error": "Invalid webhook signature."}), 401

    if db_manager.db is None:
        return jsonify({"error": "Database unavailable."}), 503

    payload = request.get_json(silent=True) or {}
    event_type = payload.get("event_type", "")
    custom_data = payload.get("data", {}).get("custom_data", {})
    user_id = custom_data.get("user_id")
    plan = custom_data.get("plan")

    if event_type == "transaction.completed" and user_id and plan in current_app.config["PLAN_LIMITS"]:
        user_oid = parse_object_id(user_id)
        if user_oid:
            db_manager.db.users.update_one(
                {"_id": user_oid},
                {"$set": {"plan": plan, "updated_at": utc_now()}},
            )
            log_activity(user_oid, "plan_upgraded", user_oid, plan)

    return jsonify({"received": True}), 200
