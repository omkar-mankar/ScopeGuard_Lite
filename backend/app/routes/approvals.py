from datetime import timedelta, timezone
from flask import Blueprint, current_app, g, jsonify, request
from app.extensions import db_manager
from app.middleware.auth import require_auth, require_db
from app.models.schemas import ALLOWED_APPROVAL_ACTIONS, clean_str, parse_object_id
from app.services.activity_service import log_activity
from app.utils.security import generate_secure_token, hash_token, iso_now, utc_now

approvals_bp = Blueprint("approvals", __name__)


def _ensure_utc(dt):
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _serialize_approval(doc: dict, analysis_map: dict | None = None) -> dict:
    a_id = str(doc["analysis_id"])
    analysis = (analysis_map or {}).get(a_id, {})
    co = analysis.get("change_order", {})
    expires_at = _ensure_utc(doc.get("expires_at"))
    now = utc_now()
    status = doc.get("status", "pending")
    if status == "pending" and expires_at and expires_at < now:
        effective_status = "expired"
    else:
        effective_status = status

    return {
        "id": str(doc["_id"]),
        "analysis_id": a_id,
        "proposal_title": co.get("title", "Change Order Proposal"),
        "project_name": co.get("project_name", ""),
        "additional_price": co.get("additional_price"),
        "currency": co.get("currency", "USD"),
        "status": effective_status,
        "revoked": bool(doc.get("revoked", False)),
        "customer_comment": doc.get("customer_comment", ""),
        "expires_at": iso_now(expires_at) if expires_at else "",
        "responded_at": iso_now(doc["responded_at"]) if doc.get("responded_at") else None,
        "created_at": iso_now(doc.get("created_at")),
    }


@approvals_bp.route("/api/analyses/<analysis_id>/share", methods=["POST"])
@require_auth
def create_share_link(analysis_id: str):
    oid = parse_object_id(analysis_id)
    if oid is None:
        return jsonify({"error": "Invalid analysis ID."}), 400

    analysis = db_manager.db.analyses.find_one({"_id": oid, "owner_id": g.user_oid})
    if not analysis:
        return jsonify({"error": "Analysis not found."}), 404

    data = request.get_json(silent=True) or {}
    try:
        expiry_days = int(data.get("expires_in_days", current_app.config["APPROVAL_EXPIRY_DAYS"]))
        expiry_days = max(1, min(90, expiry_days))
    except (TypeError, ValueError):
        return jsonify({"error": "expires_in_days must be a number between 1 and 90."}), 400

    now = utc_now()
    # Revoke earlier pending links for the same analysis so only one active link exists at a time
    db_manager.db.approvals.update_many(
        {"analysis_id": oid, "owner_id": g.user_oid, "status": "pending", "revoked": {"$ne": True}},
        {"$set": {"revoked": True, "status": "revoked", "updated_at": now}},
    )

    raw_token = generate_secure_token(32)
    expires_at = now + timedelta(days=expiry_days)
    approval_doc = {
        "analysis_id": oid,
        "owner_id": g.user_oid,
        "token_hash": hash_token(raw_token),
        "status": "pending",
        "revoked": False,
        "customer_comment": "",
        "expires_at": expires_at,
        "responded_at": None,
        "created_at": now,
    }
    res = db_manager.db.approvals.insert_one(approval_doc)
    approval_doc["_id"] = res.inserted_id

    if analysis.get("status") in {"draft", "reviewed"}:
        db_manager.db.analyses.update_one(
            {"_id": oid, "owner_id": g.user_oid},
            {"$set": {"status": "shared", "updated_at": now}},
        )

    log_activity(g.user_oid, "approval_link_created", res.inserted_id, analysis.get("change_order", {}).get("title", ""))

    approval_url = f"{current_app.config['FRONTEND_BASE_URL']}/approval/{raw_token}"
    return jsonify({
        "approval": _serialize_approval(approval_doc, {str(oid): analysis}),
        "token": raw_token,
        "approval_url": approval_url,
    }), 201


@approvals_bp.route("/api/approvals", methods=["GET"])
@require_auth
def list_approvals():
    docs = list(db_manager.db.approvals.find({"owner_id": g.user_oid}).sort("created_at", -1).limit(50))
    analysis_ids = list({d["analysis_id"] for d in docs})
    analysis_map = {}
    if analysis_ids:
        for a in db_manager.db.analyses.find({"_id": {"$in": analysis_ids}, "owner_id": g.user_oid}):
            analysis_map[str(a["_id"])] = a
    return jsonify({
        "approvals": [_serialize_approval(d, analysis_map) for d in docs]
    }), 200


@approvals_bp.route("/api/approvals/<approval_id>/revoke", methods=["POST"])
@require_auth
def revoke_approval(approval_id: str):
    oid = parse_object_id(approval_id)
    if oid is None:
        return jsonify({"error": "Invalid approval ID."}), 400

    existing = db_manager.db.approvals.find_one({"_id": oid, "owner_id": g.user_oid})
    if not existing:
        return jsonify({"error": "Approval link not found."}), 404

    now = utc_now()
    db_manager.db.approvals.update_one(
        {"_id": oid, "owner_id": g.user_oid},
        {"$set": {"revoked": True, "status": "revoked", "updated_at": now}},
    )
    log_activity(g.user_oid, "approval_link_revoked", oid)
    return jsonify({"message": "Approval link has been revoked."}), 200


@approvals_bp.route("/api/public/approval/<token>", methods=["GET"])
@require_db
def get_public_approval(token: str):
    raw_token = clean_str(token, 200)
    if not raw_token:
        return jsonify({"error": "Invalid approval link."}), 404

    approval = db_manager.db.approvals.find_one({"token_hash": hash_token(raw_token)})
    if not approval:
        return jsonify({"error": "This approval link is invalid or does not exist."}), 404

    if approval.get("revoked") or approval.get("status") == "revoked":
        return jsonify({"error": "This approval link has been revoked by the service provider."}), 410

    expires_at = _ensure_utc(approval.get("expires_at"))
    if expires_at and expires_at < utc_now():
        return jsonify({"error": "This approval link has expired."}), 410

    analysis = db_manager.db.analyses.find_one({"_id": approval["analysis_id"]})
    owner = db_manager.db.users.find_one({"_id": approval["owner_id"]})
    if not analysis or not owner:
        return jsonify({"error": "Proposal is no longer available."}), 404

    co = analysis.get("change_order", {})
    # Security: expose ONLY sanitized proposal fields, never original_scope or internal_notes.
    return jsonify({
        "proposal": {
            "freelancer_name": owner.get("full_name", "Service Provider"),
            "title": co.get("title", "Change Order Proposal"),
            "project_name": co.get("project_name", ""),
            "new_requested_work": co.get("new_requested_work", []),
            "reason_for_change": co.get("reason_for_change", ""),
            "deliverables": co.get("deliverables", []),
            "estimated_additional_timeline": co.get("estimated_additional_timeline", ""),
            "additional_price": co.get("additional_price"),
            "currency": co.get("currency", "USD"),
            "assumptions": co.get("assumptions", []),
            "exclusions": co.get("exclusions", []),
            "customer_approval_note": co.get("customer_approval_note", ""),
        },
        "approval": {
            "status": approval.get("status", "pending"),
            "customer_comment": approval.get("customer_comment", ""),
            "expires_at": iso_now(expires_at) if expires_at else "",
            "responded_at": iso_now(approval["responded_at"]) if approval.get("responded_at") else None,
        },
    }), 200


@approvals_bp.route("/api/public/approval/<token>/respond", methods=["POST"])
@require_db
def respond_public_approval(token: str):
    raw_token = clean_str(token, 200)
    if not raw_token:
        return jsonify({"error": "Invalid approval link."}), 404

    approval = db_manager.db.approvals.find_one({"token_hash": hash_token(raw_token)})
    if not approval:
        return jsonify({"error": "This approval link is invalid or does not exist."}), 404

    if approval.get("revoked") or approval.get("status") == "revoked":
        return jsonify({"error": "This approval link has been revoked."}), 410

    expires_at = _ensure_utc(approval.get("expires_at"))
    if expires_at and expires_at < utc_now():
        return jsonify({"error": "This approval link has expired."}), 410

    data = request.get_json(silent=True) or {}
    action = clean_str(data.get("action"), 32)
    comment = clean_str(data.get("customer_comment"), 2000)

    if action not in ALLOWED_APPROVAL_ACTIONS:
        return jsonify({
            "error": "Action must be one of: approved, declined, changes_requested."
        }), 400

    now = utc_now()
    db_manager.db.approvals.update_one(
        {"_id": approval["_id"]},
        {
            "$set": {
                "status": action,
                "customer_comment": comment,
                "responded_at": now,
            }
        },
    )
    db_manager.db.analyses.update_one(
        {"_id": approval["analysis_id"]},
        {"$set": {"status": action, "updated_at": now}},
    )
    log_activity(approval["owner_id"], f"customer_{action}", approval["analysis_id"], comment[:120])

    return jsonify({
        "message": "Your response has been recorded.",
        "approval": {
            "status": action,
            "customer_comment": comment,
            "responded_at": iso_now(now),
        },
    }), 200
