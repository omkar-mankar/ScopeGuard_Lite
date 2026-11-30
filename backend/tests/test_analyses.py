from tests.conftest import get_csrf_headers, register_user


def _create_sample_project(client, headers):
    res = client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "SaaS Launch Site",
            "client_name": "Horizon Labs",
            "currency": "USD",
            "original_scope": (
                "1. Five website pages\n"
                "2. Contact form\n"
                "3. Responsive design\n"
                "4. Two revision rounds"
            ),
        },
    )
    return res.get_json()["project"]["id"]


def test_analysis_demo_mode_credit_limits_and_change_order_edit(app):
    client = app.test_client()
    other_client = app.test_client()

    register_user(client, "Freelancer A", "free_a@example.com")
    headers = get_csrf_headers(client)
    project_id = _create_sample_project(client, headers)

    # First analysis succeeds
    res1 = client.post(
        f"/api/projects/{project_id}/analyse",
        headers=headers,
        json={
            "request_text": (
                "Contact form\n"
                "Add five additional pages\n"
                "Integrate Stripe payment gateway\n"
                "Create a customer dashboard"
            )
        },
    )
    assert res1.status_code == 201
    body1 = res1.get_json()
    assert body1["credits_remaining"] == 1
    analysis = body1["analysis"]
    comp = analysis["comparison_result"]
    assert comp["is_demo"] is True
    assert comp["mode"] == "demo"
    assert comp["included_items"]
    assert comp["possibly_additional_items"]
    assert "advisory_notice" in comp
    # Never invent fixed price
    assert analysis["change_order"]["additional_price"] is None

    # Every evidence quote must come from original scope
    original_scope_lower = "1. five website pages 2. contact form 3. responsive design 4. two revision rounds"
    for ev in comp["evidence"]:
        assert ev["quote"].lower() in original_scope_lower

    # Edit change order
    analysis_id = analysis["id"]
    edit_res = client.put(
        f"/api/analyses/{analysis_id}",
        headers=headers,
        json={
            "change_order": {
                "title": "Phase 2 Payment & Dashboard Expansion",
                "additional_price": 1850,
                "currency": "USD",
                "estimated_additional_timeline": "+10 business days",
                "internal_notes": "Private margin note: keep 20% buffer",
            }
        },
    )
    assert edit_res.status_code == 200
    edited = edit_res.get_json()["analysis"]
    assert edited["change_order"]["additional_price"] == 1850.0
    assert edited["status"] == "reviewed"

    # Ownership check by User B
    register_user(other_client, "Freelancer B", "free_b@example.com")
    headers_b = get_csrf_headers(other_client)
    assert other_client.get(f"/api/analyses/{analysis_id}").status_code == 404
    assert other_client.post(
        f"/api/projects/{project_id}/analyse",
        headers=headers_b,
        json={"request_text": "Add another page"},
    ).status_code == 404

    # Second analysis uses final credit
    res2 = client.post(
        f"/api/projects/{project_id}/analyse",
        headers=headers,
        json={"request_text": "Add blog section with CMS"},
    )
    assert res2.status_code == 201
    assert res2.get_json()["credits_remaining"] == 0

    # Third analysis blocked by credit limit
    res3 = client.post(
        f"/api/projects/{project_id}/analyse",
        headers=headers,
        json={"request_text": "Add multilingual support"},
    )
    assert res3.status_code == 403
    assert res3.get_json()["code"] == "CREDITS_EXHAUSTED"
