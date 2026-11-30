from datetime import timedelta
from app.extensions import db_manager
from app.utils.security import utc_now
from tests.conftest import get_csrf_headers, register_user


def test_register_login_logout_and_me(client):
    res = register_user(client, "Alex Morgan", "alex@example.com")
    assert res.status_code == 201
    data = res.get_json()
    assert data["user"]["email"] == "alex@example.com"
    assert data["user"]["plan"] == "free"
    assert data["user"]["credits_remaining"] == 2

    # Duplicate email blocked
    dup = register_user(client, "Alex Duplicate", "alex@example.com")
    assert dup.status_code == 409

    # Current user works via HTTP-only cookie
    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.get_json()["user"]["full_name"] == "Alex Morgan"

    # Logout clears session
    logout_res = client.post("/api/auth/logout", headers=get_csrf_headers(client))
    assert logout_res.status_code == 200
    me_after = client.get("/api/auth/me")
    assert me_after.status_code == 401

    # Login restores session
    login_res = client.post(
        "/api/auth/login",
        json={"email": "alex@example.com", "password": "Password123!"},
    )
    assert login_res.status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_csrf_required_for_state_changing_requests(client):
    register_user(client, "Sam Taylor", "sam@example.com")
    # Omit X-CSRF-Token header intentionally
    res = client.post(
        "/api/projects",
        json={
            "project_name": "Test Site",
            "client_name": "Acme Co",
            "original_scope": "1. Five website pages\n2. Contact form",
        },
    )
    assert res.status_code == 403


def test_forgot_and_reset_password_flow(client):
    register_user(client, "Jordan Lee", "jordan@example.com", "InitialPass123!")
    client.post("/api/auth/logout", headers=get_csrf_headers(client))

    forgot_res = client.post("/api/auth/forgot-password", json={"email": "jordan@example.com"})
    assert forgot_res.status_code == 200
    token = forgot_res.get_json()["dev_reset_token"]
    assert token

    reset_res = client.post(
        "/api/auth/reset-password",
        json={
            "token": token,
            "password": "NewPassword456!",
            "confirm_password": "NewPassword456!",
        },
    )
    assert reset_res.status_code == 200

    # Token cannot be reused
    reuse_res = client.post(
        "/api/auth/reset-password",
        json={
            "token": token,
            "password": "AnotherPass789!",
            "confirm_password": "AnotherPass789!",
        },
    )
    assert reuse_res.status_code == 400

    # Login with new password succeeds
    login_res = client.post(
        "/api/auth/login",
        json={"email": "jordan@example.com", "password": "NewPassword456!"},
    )
    assert login_res.status_code == 200

    # Expired token fails
    db_manager.db.password_resets.update_many({}, {"$set": {"expires_at": utc_now() - timedelta(minutes=5)}})
    forgot_res2 = client.post("/api/auth/forgot-password", json={"email": "jordan@example.com"})
    token2 = forgot_res2.get_json()["dev_reset_token"]
    db_manager.db.password_resets.update_many({}, {"$set": {"expires_at": utc_now() - timedelta(minutes=5)}})
    expired_res = client.post(
        "/api/auth/reset-password",
        json={
            "token": token2,
            "password": "AnotherPass789!",
            "confirm_password": "AnotherPass789!",
        },
    )
    assert expired_res.status_code == 400


def test_export_and_delete_account(client):
    register_user(client, "Casey Kim", "casey@example.com")
    headers = get_csrf_headers(client)
    client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "Brand Refresh",
            "client_name": "North Studio",
            "original_scope": "1. Logo suite\n2. Style guide PDF",
        },
    )

    export_res = client.get("/api/auth/export")
    assert export_res.status_code == 200
    export_data = export_res.get_json()
    assert export_data["user"]["email"] == "casey@example.com"
    assert len(export_data["projects"]) == 1

    del_res = client.delete("/api/auth/account", headers=headers)
    assert del_res.status_code == 200
    assert client.get("/api/auth/me").status_code == 401
