import mongomock
import pytest
from app import create_app
from app.middleware.rate_limit import rate_limiter


@pytest.fixture()
def mongo_client():
    client = mongomock.MongoClient()
    yield client
    client.close()


@pytest.fixture()
def app(mongo_client):
    rate_limiter.reset()
    test_app = create_app(
        test_config={
            "TESTING": True,
            "FLASK_ENV": "testing",
            "SECRET_KEY": "test-secret-key-at-least-32-chars-long",
            "JWT_SECRET_KEY": "test-jwt-secret-key-at-least-32-chars",
            "MONGODB_DB_NAME": "scopeguard_lite_test",
            "COOKIE_SECURE": False,
            "COOKIE_SAMESITE": "Lax",
            "AI_API_KEY": "",
            "RATE_LIMIT_ENABLED": False,
            "ALLOW_DEV_RESET_TOKEN": True,
        },
        mongo_client=mongo_client,
    )
    return test_app


@pytest.fixture()
def client(app):
    return app.test_client()


def get_csrf_headers(test_client) -> dict[str, str]:
    csrf_cookie = test_client.get_cookie("sg_csrf")
    if csrf_cookie is None:
        return {}
    return {"X-CSRF-Token": csrf_cookie.value}


def register_user(test_client, full_name: str, email: str, password: str = "Password123!"):
    return test_client.post(
        "/api/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": password,
            "confirm_password": password,
        },
    )
