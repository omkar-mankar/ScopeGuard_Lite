import hmac
from functools import wraps
from bson import ObjectId
from flask import current_app, g, jsonify, request
from app.extensions import db_manager
from app.models.schemas import parse_object_id
from app.utils.security import decode_access_token


def require_db(fn):
    """Ensure MongoDB is connected before executing database queries."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        if db_manager.db is None:
            return jsonify({
                "error": "Database service is currently unavailable. Check MONGODB_URI configuration."
            }), 503
        return fn(*args, **kwargs)

    return wrapper


def require_auth(fn):
    """Authenticate request via HTTP-only JWT cookie and enforce CSRF on state-changing methods."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        if db_manager.db is None:
            return jsonify({
                "error": "Database service is currently unavailable. Check MONGODB_URI configuration."
            }), 503

        cookie_name = current_app.config["COOKIE_NAME"]
        token = request.cookies.get(cookie_name)
        if not token:
            return jsonify({"error": "Authentication required."}), 401

        payload = decode_access_token(token)
        if not payload or not payload.get("sub"):
            return jsonify({"error": "Session expired or invalid. Please log in again."}), 401

        user_oid = parse_object_id(payload["sub"])
        if not isinstance(user_oid, ObjectId):
            return jsonify({"error": "Invalid user session."}), 401

        user = db_manager.db.users.find_one({"_id": user_oid})
        if not user:
            return jsonify({"error": "Account not found."}), 401

        if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
            csrf_cookie = request.cookies.get(current_app.config["CSRF_COOKIE_NAME"], "")
            csrf_header = request.headers.get("X-CSRF-Token", "")
            if not csrf_cookie or not csrf_header or not hmac.compare_digest(csrf_cookie, csrf_header):
                return jsonify({"error": "CSRF verification failed. Please refresh and try again."}), 403

        g.current_user = user
        g.user_id = str(user["_id"])
        g.user_oid = user["_id"]
        return fn(*args, **kwargs)

    return wrapper
