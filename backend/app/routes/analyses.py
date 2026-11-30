from flask import Blueprint, g, jsonify, request
from pymongo.errors import PyMongoError
from app.extensions import db_manager
from app.middleware.auth import require_auth
from app.middleware.rate_limit import rate_limit
from app.models.schemas import (
    ALLOWED_ANALYSIS_STATUSES,
    clean_str,
    parse_object_id,
    validate_change_order_payload,
)
from app.services.activity_service import log_activity
from app.services.ai_service import analyse_scope_request
from app.services.usage_service import get_plan_info, has_available_credits
from app.utils.security import iso_now, utc_now

analyses_bp = Blueprint("analyses", __name__)


def serialize_analysis(doc: dict, project_map: dict | None = None) -> dict:
    proj_id = str(doc["project_id"])
    project_info = (project_map or {}).get(proj_id, {})
    return {
        "id": str(doc["_id"]),
        "project_id": proj_id,
        "project_name": project_info.get("project_name") or doc.get("change_order", {}).get("project_name", ""),
        "client_name": project_info.get("client_name", ""),
        "request_text": doc.get("request_text", ""),
        "comparison_result": doc.get("comparison_result", {}),
        "change_order": doc.get("change_order", {}),
        "status": doc.get("status", "draft"),
        "created_at": iso_now(doc.get("created_at")),
        "updated_at": iso_now(doc.get("updated_at")),
    }


@analyses_bp.route("/api/projects/<project_id>/analyse", methods=["POST"])
@require_auth
@rate_limit("ai_analysis", limit=15, window_seconds=300)
def analyse_request(project_id: str):
    oid = parse_object_id(project_id)
    if oid is None:
        return jsonify({"error": "Invalid project ID."}), 400

    project = db_manager.db.projects.find_one({"_id": oid, "owner_id": g.user_oid})
    if not project:
        return jsonify({"error": "Project not found."}), 404

    if not has_available_credits(g.current_user):
        plan_info = get_plan_info(g.current_user)
        return jsonify({
            "error": (
                f"You have used all {plan_info['credits_limit']} analysis credit(s) on your "
                f"{plan_info['plan_name']} plan. Upgrade to run more analyses."
            ),
            "code": "CREDITS_EXHAUSTED",
        }), 403

    data = request.get_json(silent=True) or {}
    request_text = clean_str(data.get("request_text"), 8000)
    if len(request_text) < 5:
        return jsonify({"error": "Please enter the client's new request (at least 5 characters)."}), 400

    try:
        ai_output = analyse_scope_request(project, request_text)
    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 502

    now = utc_now()
    analysis_doc = {
        "owner_id": g.user_oid,
        "project_id": oid,
        "request_text": request_text,
        "comparison_result": ai_output["comparison_result"],
        "change_order": ai_output["change_order"],
        "status": "draft",
        "created_at": now,
        "updated_at": now,
    }

    try:
        res = db_manager.db.analyses.insert_one(analysis_doc)
        analysis_doc["_id"] = res.inserted_id
        db_manager.db.users.update_one(
            {"_id": g.user_oid},
            {"$inc": {"analysis_credits_used": 1}, "$set": {"updated_at": now}},
        )
    except PyMongoError:
        return jsonify({"error": "Failed to save analysis."}), 500

    updated_user = db_manager.db.users.find_one({"_id": g.user_oid})
    plan_info = get_plan_info(updated_user)
    log_activity(g.user_oid, "analysis_created", analysis_doc["_id"], project.get("project_name", ""))

    project_map = {str(project["_id"]): project}
    return jsonify({
        "analysis": serialize_analysis(analysis_doc, project_map),
        "credits_remaining": plan_info["credits_remaining"],
        "credits_used": plan_info["credits_used"],
    }), 201


@analyses_bp.route("/api/analyses", methods=["GET"])
@require_auth
def list_analyses():
    project_id_raw = clean_str(request.args.get("project_id", ""), 64)
    status_filter = clean_str(request.args.get("status", ""), 32)
    try:
        page = max(1, int(request.args.get("page", 1)))
        limit = min(50, max(1, int(request.args.get("limit", 12))))
    except ValueError:
        return jsonify({"error": "Invalid pagination parameters."}), 400

    query: dict = {"owner_id": g.user_oid}
    if project_id_raw:
        p_oid = parse_object_id(project_id_raw)
        if p_oid is None:
            return jsonify({"error": "Invalid project_id filter."}), 400
        query["project_id"] = p_oid
    if status_filter:
        query["status"] = status_filter

    total = db_manager.db.analyses.count_documents(query)
    skip = (page - 1) * limit
    docs = list(
        db_manager.db.analyses.find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    project_ids = list({d["project_id"] for d in docs})
    project_map = {}
    if project_ids:
        for p in db_manager.db.projects.find({"_id": {"$in": project_ids}, "owner_id": g.user_oid}):
            project_map[str(p["_id"])] = p

    return jsonify({
        "analyses": [serialize_analysis(d, project_map) for d in docs],
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": max(1, (total + limit - 1) // limit),
        },
    }), 200


@analyses_bp.route("/api/analyses/<analysis_id>", methods=["GET"])
@require_auth
def get_analysis(analysis_id: str):
    oid = parse_object_id(analysis_id)
    if oid is None:
        return jsonify({"error": "Invalid analysis ID."}), 400

    doc = db_manager.db.analyses.find_one({"_id": oid, "owner_id": g.user_oid})
    if not doc:
        return jsonify({"error": "Analysis not found."}), 404

    project = db_manager.db.projects.find_one({"_id": doc["project_id"], "owner_id": g.user_oid})
    project_map = {str(project["_id"]): project} if project else {}
    return jsonify({"analysis": serialize_analysis(doc, project_map)}), 200


@analyses_bp.route("/api/analyses/<analysis_id>", methods=["PUT"])
@require_auth
def update_analysis(analysis_id: str):
    oid = parse_object_id(analysis_id)
    if oid is None:
        return jsonify({"error": "Invalid analysis ID."}), 400

    existing = db_manager.db.analyses.find_one({"_id": oid, "owner_id": g.user_oid})
    if not existing:
        return jsonify({"error": "Analysis not found."}), 404

    data = request.get_json(silent=True) or {}
    updates: dict = {"updated_at": utc_now()}

    if "change_order" in data:
        if not isinstance(data["change_order"], dict):
            return jsonify({"error": "change_order must be an object."}), 400
        updated_co, err = validate_change_order_payload(
            data["change_order"], existing.get("change_order", {})
        )
        if err or updated_co is None:
            return jsonify({"error": err or "Invalid change order data."}), 400
        updates["change_order"] = updated_co

    if "status" in data:
        new_status = clean_str(data.get("status"), 32)
        if new_status not in ALLOWED_ANALYSIS_STATUSES:
            return jsonify({"error": "Invalid analysis status."}), 400
        updates["status"] = new_status
    elif existing.get("status") == "draft" and "change_order" in data:
        updates["status"] = "reviewed"

    db_manager.db.analyses.update_one({"_id": oid, "owner_id": g.user_oid}, {"$set": updates})
    updated = db_manager.db.analyses.find_one({"_id": oid, "owner_id": g.user_oid})

    log_activity(g.user_oid, "change_order_updated", oid, updated.get("change_order", {}).get("title", ""))
    project = db_manager.db.projects.find_one({"_id": updated["project_id"], "owner_id": g.user_oid})
    project_map = {str(project["_id"]): project} if project else {}
    return jsonify({"analysis": serialize_analysis(updated, project_map)}), 200


@analyses_bp.route("/api/analyses/<analysis_id>", methods=["DELETE"])
@require_auth
def delete_analysis(analysis_id: str):
    oid = parse_object_id(analysis_id)
    if oid is None:
        return jsonify({"error": "Invalid analysis ID."}), 400

    existing = db_manager.db.analyses.find_one({"_id": oid, "owner_id": g.user_oid})
    if not existing:
        return jsonify({"error": "Analysis not found."}), 404

    db_manager.db.approvals.delete_many({"owner_id": g.user_oid, "analysis_id": oid})
    db_manager.db.analyses.delete_one({"_id": oid, "owner_id": g.user_oid})
    log_activity(g.user_oid, "analysis_deleted", oid)
    return jsonify({"message": "Analysis and linked approval links deleted."}), 200
