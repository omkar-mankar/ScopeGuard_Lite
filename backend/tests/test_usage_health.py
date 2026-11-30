from app.middleware.rate_limit import rate_limiter
from tests.conftest import get_csrf_headers, register_user


def test_health_and_usage_summary(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    h_json = health.get_json()
    assert h_json["status"] == "ok"
    assert h_json["database"] == "connected"
    assert h_json["ai_mode"] == "demo"

    register_user(client, "Metrics User", "metrics@example.com")
    headers = get_csrf_headers(client)

    proj_res = client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "Web App",
            "client_name": "Delta Inc",
            "original_scope": "1. Login screen\n2. User profile page",
        },
    )
    pid = proj_res.get_json()["project"]["id"]

    client.post(
        f"/api/projects/{pid}/analyse",
        headers=headers,
        json={"request_text": "Add billing invoices and admin analytics dashboard"},
    )

    usage = client.get("/api/usage")
    assert usage.status_code == 200
    u_json = usage.get_json()
    assert u_json["summary"]["total_projects"] == 1
    assert u_json["summary"]["total_analyses"] == 1
    assert u_json["summary"]["remaining_free_credits"] == 1
    assert u_json["summary"]["additional_requests_identified"] >= 1
    assert len(u_json["recent_projects"]) == 1
    assert len(u_json["recent_analyses"]) == 1


def test_login_rate_limiting(app):
    app.config["RATE_LIMIT_ENABLED"] = True
    rate_limiter.reset()
    client = app.test_client()

    for _ in range(10):
        res = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
        assert res.status_code == 401

    limited = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
    assert limited.status_code == 429
