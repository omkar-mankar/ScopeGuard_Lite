from flask import Blueprint, g, jsonify
from app.extensions import db_manager
from app.middleware.auth import require_auth
from app.routes.analyses import serialize_analysis
from app.routes.projects import serialize_project
from app.services.activity_service import serialize_activity
from app.services.usage_service import get_plan_info

usage_bp = Blueprint("usage", __name__, url_prefix="/api/usage")


@usage_bp.route("", methods=["GET"])
@require_auth
def get_usage_and_summary():
    owner_id = g.user_oid
    plan_info = get_plan_info(g.current_user)

    total_projects = db_manager.db.projects.count_documents({"owner_id": owner_id})
    all_analyses = list(
        db_manager.db.analyses.find({"owner_id": owner_id}).sort("created_at", -1)
    )
    total_analyses = len(all_analyses)

    additional_requests_identified = sum(
        len(a.get("comparison_result", {}).get("possibly_additional_items", []))
        for a in all_analyses
    )

    customer_approvals = db_manager.db.approvals.count_documents({
        "owner_id": owner_id,
        "status": "approved",
    })
    pending_approvals = db_manager.db.approvals.count_documents({
        "owner_id": owner_id,
        "status": "pending",
        "revoked": {"$ne": True},
    })

    recent_project_docs = list(
        db_manager.db.projects.find({"owner_id": owner_id}).sort("updated_at", -1).limit(5)
    )
    project_map = {str(p["_id"]): p for p in recent_project_docs}
    for a in all_analyses[:5]:
        pid = str(a["project_id"])
        if pid not in project_map:
            p = db_manager.db.projects.find_one({"_id": a["project_id"], "owner_id": owner_id})
            if p:
                project_map[pid] = p

    recent_activity_docs = list(
        db_manager.db.activity_logs.find({"owner_id": owner_id}).sort("created_at", -1).limit(8)
    )

    return jsonify({
        "usage": plan_info,
        "summary": {
            "total_projects": total_projects,
            "total_analyses": total_analyses,
            "additional_requests_identified": additional_requests_identified,
            "customer_approvals": customer_approvals,
            "pending_approvals": pending_approvals,
            "remaining_free_credits": plan_info["credits_remaining"],
        },
        "recent_projects": [serialize_project(p) for p in recent_project_docs],
        "recent_analyses": [serialize_analysis(a, project_map) for a in all_analyses[:5]],
        "recent_activity": [serialize_activity(act) for act in recent_activity_docs],
    }), 200
