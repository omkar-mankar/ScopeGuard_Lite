import os
from dotenv import load_dotenv

load_dotenv()


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


class Config:
    """Application configuration loaded from environment variables."""

    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = FLASK_ENV == "development"
    PORT = int(os.getenv("PORT", "5000"))

    SECRET_KEY = os.getenv("SECRET_KEY", "dev-insecure-secret-change-in-production")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", SECRET_KEY)
    JWT_EXPIRY_HOURS = int(os.getenv("JWT_EXPIRY_HOURS", "72"))

    MONGODB_URI = os.getenv("MONGODB_URI", "")
    MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "scopeguard_lite")

    CORS_ORIGINS = [
        origin.strip().rstrip("/")
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]

    COOKIE_NAME = "sg_session"
    CSRF_COOKIE_NAME = "sg_csrf"
    COOKIE_SECURE = _parse_bool(
        os.getenv("COOKIE_SECURE"),
        default=(FLASK_ENV == "production"),
    )
    COOKIE_SAMESITE = os.getenv(
        "COOKIE_SAMESITE",
        "None" if FLASK_ENV == "production" else "Lax",
    )
    FRONTEND_BASE_URL = os.getenv("FRONTEND_BASE_URL", "http://localhost:5173").rstrip("/")

    # Server-side AI integration (OpenAI-compatible)
    AI_API_KEY = os.getenv("AI_API_KEY", "").strip()
    AI_BASE_URL = os.getenv("AI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    AI_MODEL = os.getenv("AI_MODEL", "gpt-4o-mini").strip()
    AI_TIMEOUT_SECONDS = int(os.getenv("AI_TIMEOUT_SECONDS", "45"))

    # Payment-ready placeholders
    PILOT_CHECKOUT_URL = os.getenv("PILOT_CHECKOUT_URL", "").strip()
    PADDLE_CLIENT_SIDE_TOKEN = os.getenv("PADDLE_CLIENT_SIDE_TOKEN", "").strip()
    PADDLE_WEBHOOK_SECRET = os.getenv("PADDLE_WEBHOOK_SECRET", "").strip()

    ALLOW_DEV_RESET_TOKEN = _parse_bool(
        os.getenv("ALLOW_DEV_RESET_TOKEN"),
        default=(FLASK_ENV != "production"),
    )

    PLAN_LIMITS = {
        "free": {"name": "Free", "credits": 2, "projects": 1},
        "founding_pilot": {"name": "Founding Pilot", "credits": 3, "projects": 1},
        "solo_pro": {"name": "Solo Pro", "credits": 25, "projects": 25},
        "agency": {"name": "Agency", "credits": 100, "projects": 100},
    }

    APPROVAL_EXPIRY_DAYS = int(os.getenv("APPROVAL_EXPIRY_DAYS", "14"))
    RATE_LIMIT_ENABLED = _parse_bool(os.getenv("RATE_LIMIT_ENABLED"), default=True)
