from typing import Any
from flask import current_app


def get_plan_info(user: dict[str, Any]) -> dict[str, Any]:
    """Compute plan entitlements and remaining analysis credits from MongoDB user state."""
    plan_key = user.get("plan", "free")
    plan_limits = current_app.config["PLAN_LIMITS"]
    config = plan_limits.get(plan_key, plan_limits["free"])

    credits_limit = int(config["credits"])
    projects_limit = int(config["projects"])
    credits_used = int(user.get("analysis_credits_used", 0))
    credits_remaining = max(0, credits_limit - credits_used)

    return {
        "plan": plan_key,
        "plan_name": config["name"],
        "credits_limit": credits_limit,
        "credits_used": credits_used,
        "credits_remaining": credits_remaining,
        "projects_limit": projects_limit,
        "pilot_checkout_configured": bool(current_app.config.get("PILOT_CHECKOUT_URL")),
        "pilot_checkout_url": current_app.config.get("PILOT_CHECKOUT_URL") or None,
        "paddle_configured": bool(
            current_app.config.get("PADDLE_CLIENT_SIDE_TOKEN")
            and current_app.config.get("PADDLE_WEBHOOK_SECRET")
        ),
    }


def has_available_credits(user: dict[str, Any]) -> bool:
    info = get_plan_info(user)
    return info["credits_remaining"] > 0
