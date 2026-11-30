from pymongo.errors import PyMongoError
from flask import Blueprint, g, jsonify, request
from app.extensions import db_manager
from app.middleware.auth import require_auth
from app.models.schemas import clean_str, parse_object_id, validate_project_payload
from app.services.activity_service import log_activity
from app.services.usage_service import get_plan_info
from app.utils.security import iso_now, utc_now

projects_bp = Blueprint("projects", __name__, url_prefix="/api/projects")


def serialize_project(doc: dict, analyses_count: int | None = None) -> dict:
    item = {
        "id": str(doc["_id"]),
        "project_name": doc.get("project_name", ""),
        "client_name": doc.get("client_name", ""),
        "client_email": doc.get("client_email", ""),
        "project_description": doc.get("project_description", ""),
        "currency": doc.get("currency", "USD"),
        "original_scope": doc.get("original_scope", ""),
        "start_date": doc.get("start_date", ""),
        "expected_completion_date": doc.get("expected_completion_date", ""),
        "created_at": iso_now(doc.get("created_at")),
        "updated_at": iso_now(doc.get("updated_at")),
    }
    if analyses_count is not None:
        item["analyses_count"] = analyses_count
    return item


@projects_bp.route("", methods=["GET"])
@require_auth
def list_projects():
    search = clean_str(request.args.get("search", ""), 120)
    try:
        page = max(1, int(request.args.get("page", 1)))
        limit = min(50, max(1, int(request.args.get("limit", 12))))
    except ValueError:
        return jsonify({"error": "Invalid pagination parameters."}), 400

    query: dict = {"owner_id": g.user_oid}
    if search:
        escaped = search.replace("\\", "\\\\").replace(".", "\\.").replace("*", "\\*")
        regex = {"$regex": escaped, "$options": "i"}
        query["$or"] = [
            {"project_name": regex},
            {"client_name": regex},
            {"project_description": regex},
        ]

    total = db_manager.db.projects.count_documents(query)
    skip = (page - 1) * limit
    docs = list(
        db_manager.db.projects.find(query)
        .sort("updated_at", -1)
        .skip(skip)
        .limit(limit)
    )

    project_ids = [d["_id"] for d in docs]
    counts: dict[str, int] = {}
    if project_ids:
        pipeline = [
            {"$match": {"owner_id": g.user_oid, "project_id": {"$in": project_ids}}},
            {"$group": {"_id": "$project_id", "count": {"$sum": 1}}},
        ]
        for row in db_manager.db.analyses.aggregate(pipeline):
            counts[str(row["_id"])] = row["count"]

    return jsonify({
        "projects": [serialize_project(d, counts.get(str(d["_id"]), 0)) for d in docs],
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": max(1, (total + limit - 1) // limit),
        },
    }), 200


@projects_bp.route("", methods=["POST"])
@require_auth
def create_project():
    plan_info = get_plan_info(g.current_user)
    existing_count = db_manager.db.projects.count_documents({"owner_id": g.user_oid})
    if existing_count >= plan_info["projects_limit"]:
        return jsonify({
            "error": (
                f"Your {plan_info['plan_name']} plan allows up to {plan_info['projects_limit']} project(s). "
                "Upgrade your plan to manage additional projects."
            ),
            "code": "PROJECT_LIMIT_REACHED",
        }), 403

    data = request.get_json(silent=True) or {}
    cleaned, err = validate_project_payload(data, partial=False)
    if err or cleaned is None:
        return jsonify({"error": err or "Invalid project payload."}), 400

    now = utc_now()
    doc = {
        **cleaned,
        "owner_id": g.user_oid,
        "created_at": now,
        "updated_at": now,
    }

    try:
        res = db_manager.db.projects.insert_one(doc)
        doc["_id"] = res.inserted_id
    except PyMongoError:
        return jsonify({"error": "Failed to save project."}), 500

    log_activity(g.user_oid, "project_created", doc["_id"], doc["project_name"])
    return jsonify({"project": serialize_project(doc, 0)}), 201


@projects_bp.route("/<project_id>", methods=["GET"])
@require_auth
def get_project(project_id: str):
    oid = parse_object_id(project_id)
    if oid is None:
        return jsonify({"error": "Invalid project ID."}), 400

    doc = db_manager.db.projects.find_one({"_id": oid, "owner_id": g.user_oid})
    if not doc:
        return jsonify({"error": "Project not found."}), 404

    analyses_count = db_manager.db.analyses.count_documents({"owner_id": g.user_oid, "project_id": oid})
    return jsonify({"project": serialize_project(doc, analyses_count)}), 200


@projects_bp.route("/<project_id>", methods=["PUT"])
@require_auth
def update_project(project_id: str):
    oid = parse_object_id(project_id)
    if oid is None:
        return jsonify({"error": "Invalid project ID."}), 400

    existing = db_manager.db.projects.find_one({"_id": oid, "owner_id": g.user_oid})
    if not existing:
        return jsonify({"error": "Project not found."}), 404

    data = request.get_json(silent=True) or {}
    cleaned, err = validate_project_payload(data, partial=True)
    if err or cleaned is None:
        return jsonify({"error": err or "Invalid project update payload."}), 400

    cleaned["updated_at"] = utc_now()
    db_manager.db.projects.update_one({"_id": oid, "owner_id": g.user_oid}, {"$set": cleaned})
    updated = db_manager.db.projects.find_one({"_id": oid, "owner_id": g.user_oid})

    log_activity(g.user_oid, "project_updated", oid, updated.get("project_name", ""))
    analyses_count = db_manager.db.analyses.count_documents({"owner_id": g.user_oid, "project_id": oid})
    return jsonify({"project": serialize_project(updated, analyses_count)}), 200


@projects_bp.route("/<project_id>", methods=["DELETE"])
@require_auth
def delete_project(project_id: str):
    oid = parse_object_id(project_id)
    if oid is None:
        return jsonify({"error": "Invalid project ID."}), 400

    existing = db_manager.db.projects.find_one({"_id": oid, "owner_id": g.user_oid})
    if not existing:
        return jsonify({"error": "Project not found."}), 404

    # Remove linked analyses and approval links owned by this user
    linked_analyses = list(
        db_manager.db.analyses.find({"owner_id": g.user_oid, "project_id": oid}, {"_id": 1})
    )
    analysis_ids = [a["_id"] for a in linked_analyses]
    if analysis_ids:
        db_manager.db.approvals.delete_many({"owner_id": g.user_oid, "analysis_id": {"$in": analysis_ids}})
        db_manager.db.analyses.delete_many({"owner_id": g.user_oid, "project_id": oid})

    db_manager.db.projects.delete_one({"_id": oid, "owner_id": g.user_oid})
    log_activity(g.user_oid, "project_deleted", oid, existing.get("project_name", ""))
    return jsonify({"message": "Project and linked analyses deleted."}), 200
