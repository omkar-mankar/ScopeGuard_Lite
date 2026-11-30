from datetime import timedelta
from flask import Blueprint, current_app, g, jsonify, make_response, request
from pymongo.errors import DuplicateKeyError, PyMongoError
from app.extensions import db_manager
from app.middleware.auth import require_auth, require_db
from app.middleware.rate_limit import rate_limit
from app.models.schemas import EMAIL_RE, clean_str, validate_registration
from app.services.activity_service import log_activity
from app.services.usage_service import get_plan_info
from app.utils.security import (
    create_access_token,
    generate_secure_token,
    hash_password,
    hash_token,
    iso_now,
    utc_now,
    verify_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _serialize_user(user: dict) -> dict:
    plan_info = get_plan_info(user)
    return {
        "id": str(user["_id"]),
        "full_name": user.get("full_name", ""),
        "email": user.get("email", ""),
        "plan": plan_info["plan"],
        "plan_name": plan_info["plan_name"],
        "analysis_credits_used": plan_info["credits_used"],
        "credits_limit": plan_info["credits_limit"],
        "credits_remaining": plan_info["credits_remaining"],
        "projects_limit": plan_info["projects_limit"],
        "created_at": iso_now(user.get("created_at")),
    }


def _set_auth_cookies(response, user: dict) -> None:
    token = create_access_token(str(user["_id"]), user["email"])
    csrf_token = generate_secure_token(24)
    secure = current_app.config["COOKIE_SECURE"]
    samesite = current_app.config["COOKIE_SAMESITE"]
    max_age = current_app.config["JWT_EXPIRY_HOURS"] * 3600

    response.set_cookie(
        current_app.config["COOKIE_NAME"],
        value=token,
        httponly=True,
        secure=secure,
        samesite=samesite,
        max_age=max_age,
        path="/",
    )
    response.set_cookie(
        current_app.config["CSRF_COOKIE_NAME"],
        value=csrf_token,
        httponly=False,
        secure=secure,
        samesite=samesite,
        max_age=max_age,
        path="/",
    )


def _clear_auth_cookies(response) -> None:
    secure = current_app.config["COOKIE_SECURE"]
    samesite = current_app.config["COOKIE_SAMESITE"]
    for name in (current_app.config["COOKIE_NAME"], current_app.config["CSRF_COOKIE_NAME"]):
        response.delete_cookie(name, path="/", samesite=samesite, secure=secure)


@auth_bp.route("/register", methods=["POST"])
@require_db
@rate_limit("register", limit=10, window_seconds=300)
def register():
    data = request.get_json(silent=True) or {}
    cleaned, err = validate_registration(data)
    if err or cleaned is None:
        return jsonify({"error": err or "Invalid registration input."}), 400

    now = utc_now()
    user_doc = {
        "full_name": cleaned["full_name"],
        "email": cleaned["email"],
        "password_hash": hash_password(cleaned["password"]),
        "plan": "free",
        "analysis_credits_used": 0,
        "created_at": now,
        "updated_at": now,
    }

    try:
        result = db_manager.db.users.insert_one(user_doc)
        user_doc["_id"] = result.inserted_id
    except DuplicateKeyError:
        return jsonify({"error": "An account with this email already exists."}), 409
    except PyMongoError:
        return jsonify({"error": "Could not create account. Please try again."}), 500

    log_activity(user_doc["_id"], "account_registered", user_doc["_id"], "Created ScopeGuard Lite account")
    resp = make_response(jsonify({"user": _serialize_user(user_doc)}), 201)
    _set_auth_cookies(resp, user_doc)
    return resp


@auth_bp.route("/login", methods=["POST"])
@require_db
@rate_limit("login", limit=10, window_seconds=300)
def login():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 254).lower()
    password = data.get("password") if isinstance(data.get("password"), str) else ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = db_manager.db.users.find_one({"email": email})
    if not user or not verify_password(password, user.get("password_hash", "")):
        return jsonify({"error": "Invalid email or password."}), 401

    log_activity(user["_id"], "user_logged_in", user["_id"])
    resp = make_response(jsonify({"user": _serialize_user(user)}), 200)
    _set_auth_cookies(resp, user)
    return resp


@auth_bp.route("/logout", methods=["POST"])
def logout():
    resp = make_response(jsonify({"message": "Logged out successfully."}), 200)
    _clear_auth_cookies(resp)
    return resp


@auth_bp.route("/me", methods=["GET"])
@require_auth
def get_me():
    return jsonify({"user": _serialize_user(g.current_user)}), 200


@auth_bp.route("/forgot-password", methods=["POST"])
@require_db
@rate_limit("forgot_password", limit=5, window_seconds=300)
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 254).lower()
    if not EMAIL_RE.match(email):
        return jsonify({"error": "Please provide a valid email address."}), 400

    user = db_manager.db.users.find_one({"email": email})
    dev_token = None

    if user:
        raw_token = generate_secure_token(32)
        now = utc_now()
        db_manager.db.password_resets.insert_one({
            "user_id": user["_id"],
            "token_hash": hash_token(raw_token),
            "used": False,
            "expires_at": now + timedelta(hours=1),
            "created_at": now,
        })
        log_activity(user["_id"], "password_reset_requested", user["_id"])
        if current_app.config.get("ALLOW_DEV_RESET_TOKEN"):
            dev_token = raw_token

    payload = {
        "message": (
            "If an account exists for that email, password reset instructions have been prepared."
        )
    }
    if dev_token:
        payload["dev_reset_token"] = dev_token
        payload["dev_reset_url"] = f"{current_app.config['FRONTEND_BASE_URL']}/reset-password?token={dev_token}"

    return jsonify(payload), 200


@auth_bp.route("/reset-password", methods=["POST"])
@require_db
@rate_limit("reset_password", limit=10, window_seconds=300)
def reset_password():
    data = request.get_json(silent=True) or {}
    raw_token = clean_str(data.get("token"), 300)
    password = data.get("password") if isinstance(data.get("password"), str) else ""
    confirm_password = data.get("confirm_password") if isinstance(data.get("confirm_password"), str) else ""

    if not raw_token:
        return jsonify({"error": "Reset token is required."}), 400
    if len(password) < 8:
        return jsonify({"error": "New password must be at least 8 characters long."}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    token_digest = hash_token(raw_token)
    reset_doc = db_manager.db.password_resets.find_one({"token_hash": token_digest})
    if not reset_doc or reset_doc.get("used"):
        return jsonify({"error": "Invalid or already used password reset token."}), 400

    expires_at = reset_doc.get("expires_at")
    now = utc_now()
    if expires_at is not None:
        if expires_at.tzinfo is None:
            from datetime import timezone
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < now:
            return jsonify({"error": "Password reset token has expired."}), 400

    db_manager.db.users.update_one(
        {"_id": reset_doc["user_id"]},
        {"$set": {"password_hash": hash_password(password), "updated_at": now}},
    )
    db_manager.db.password_resets.update_one(
        {"_id": reset_doc["_id"]},
        {"$set": {"used": True, "used_at": now}},
    )
    log_activity(reset_doc["user_id"], "password_reset_completed", reset_doc["user_id"])

    return jsonify({"message": "Password has been reset. You can now log in."}), 200


@auth_bp.route("/export", methods=["GET"])
@require_auth
def export_user_data():
    """Export all user-owned data as structured JSON for privacy portability."""
    owner_id = g.user_oid
    projects = list(db_manager.db.projects.find({"owner_id": owner_id}))
    analyses = list(db_manager.db.analyses.find({"owner_id": owner_id}))
    approvals = list(db_manager.db.approvals.find({"owner_id": owner_id}))

    def _clean_doc(doc: dict) -> dict:
        out = {}
        for k, v in doc.items():
            if k in {"password_hash", "token_hash"}:
                continue
            if hasattr(v, "isoformat"):
                out[k] = v.isoformat()
            elif k in {"_id", "owner_id", "project_id", "analysis_id"}:
                out[k] = str(v)
            else:
                out[k] = v
        return out

    return jsonify({
        "exported_at": iso_now(),
        "user": _serialize_user(g.current_user),
        "projects": [_clean_doc(p) for p in projects],
        "analyses": [_clean_doc(a) for a in analyses],
        "approvals": [_clean_doc(ap) for ap in approvals],
    }), 200


@auth_bp.route("/account", methods=["DELETE"])
@require_auth
def delete_account():
    """Permanently delete the authenticated user and all owned records."""
    owner_id = g.user_oid
    db_manager.db.approvals.delete_many({"owner_id": owner_id})
    db_manager.db.analyses.delete_many({"owner_id": owner_id})
    db_manager.db.projects.delete_many({"owner_id": owner_id})
    db_manager.db.activity_logs.delete_many({"owner_id": owner_id})
    db_manager.db.password_resets.delete_many({"user_id": owner_id})
    db_manager.db.users.delete_one({"_id": owner_id})

    resp = make_response(jsonify({"message": "Account and all associated data deleted permanently."}), 200)
    _clear_auth_cookies(resp)
    return resp
