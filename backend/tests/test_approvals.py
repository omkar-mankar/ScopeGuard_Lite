from datetime import timedelta
from app.extensions import db_manager
from app.utils.security import utc_now
from tests.conftest import get_csrf_headers, register_user


def test_customer_approval_lifecycle_and_security(client):
    register_user(client, "Studio Prime", "studio@example.com")
    headers = get_csrf_headers(client)

    proj_res = client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "E-commerce Rebuild",
            "client_name": "Oak & Pine",
            "currency": "USD",
            "original_scope": "1. Home and catalog pages\n2. Basic contact form\n3. SECRET_CLAUSE_INTERNAL_ONLY",
        },
    )
    project_id = proj_res.get_json()["project"]["id"]

    ana_res = client.post(
        f"/api/projects/{project_id}/analyse",
        headers=headers,
        json={"request_text": "Integrate Stripe payment gateway and wholesale portal"},
    )
    analysis_id = ana_res.get_json()["analysis"]["id"]

    client.put(
        f"/api/analyses/{analysis_id}",
        headers=headers,
        json={
            "change_order": {
                "title": "Stripe & Wholesale Portal Add-on",
                "additional_price": 1200,
                "internal_notes": "CONFIDENTIAL_FREELANCER_COST_NOTE",
            }
        },
    )

    share_res = client.post(f"/api/analyses/{analysis_id}/share", headers=headers, json={})
    assert share_res.status_code == 201
    raw_token = share_res.get_json()["token"]
    approval_id = share_res.get_json()["approval"]["id"]

    # Database must never store plaintext token
    stored = db_manager.db.approvals.find_one({})
    assert stored["token_hash"] != raw_token
    assert "token" not in stored

    # Public client fetches proposal WITHOUT auth
    anon_client = client.application.test_client()
    pub_get = anon_client.get(f"/api/public/approval/{raw_token}")
    assert pub_get.status_code == 200
    pub_data = pub_get.get_json()
    assert pub_data["proposal"]["freelancer_name"] == "Studio Prime"
    assert pub_data["proposal"]["additional_price"] == 1200.0
    # Must NOT leak original scope or internal notes
    raw_text = str(pub_data)
    assert "CONFIDENTIAL_FREELANCER_COST_NOTE" not in raw_text
    assert "SECRET_CLAUSE_INTERNAL_ONLY" not in raw_text

    # Customer responds: approve
    resp_res = anon_client.post(
        f"/api/public/approval/{raw_token}/respond",
        json={"action": "approved", "customer_comment": "Approved, please proceed this week."},
    )
    assert resp_res.status_code == 200
    assert resp_res.get_json()["approval"]["status"] == "approved"

    # Owner sees updated analysis status
    owner_ana = client.get(f"/api/analyses/{analysis_id}").get_json()["analysis"]
    assert owner_ana["status"] == "approved"

    # Invalid token returns 404
    assert anon_client.get("/api/public/approval/not-a-valid-token").status_code == 404

    # Revoked token returns 410
    revoke_res = client.post(f"/api/approvals/{approval_id}/revoke", headers=headers)
    assert revoke_res.status_code == 200
    assert anon_client.get(f"/api/public/approval/{raw_token}").status_code == 410

    # Expired token returns 410
    share_res2 = client.post(f"/api/analyses/{analysis_id}/share", headers=headers, json={})
    raw_token2 = share_res2.get_json()["token"]
    db_manager.db.approvals.update_many(
        {"revoked": {"$ne": True}},
        {"$set": {"expires_at": utc_now() - timedelta(days=1)}},
    )
    assert anon_client.get(f"/api/public/approval/{raw_token2}").status_code == 410
    assert anon_client.post(
        f"/api/public/approval/{raw_token2}/respond",
        json={"action": "declined"},
    ).status_code == 410
