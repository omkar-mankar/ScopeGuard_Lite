from tests.conftest import get_csrf_headers, register_user


def test_project_crud_and_free_limit(client):
    register_user(client, "Owner One", "owner1@example.com")
    headers = get_csrf_headers(client)

    create_res = client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "Marketing Website",
            "client_name": "Bright Co",
            "client_email": "client@bright.co",
            "currency": "USD",
            "project_description": "Company marketing site",
            "original_scope": "1. Five website pages\n2. Responsive design\n3. Contact form\n4. Basic SEO\n5. Two revision rounds",
        },
    )
    assert create_res.status_code == 201
    project_id = create_res.get_json()["project"]["id"]

    # Free plan allows 1 project
    limit_res = client.post(
        "/api/projects",
        headers=headers,
        json={
            "project_name": "Second Project",
            "client_name": "Other Client",
            "original_scope": "1. Landing page\n2. Contact form",
        },
    )
    assert limit_res.status_code == 403
    assert limit_res.get_json()["code"] == "PROJECT_LIMIT_REACHED"

    # List & search
    list_res = client.get("/api/projects?search=Bright")
    assert list_res.status_code == 200
    assert len(list_res.get_json()["projects"]) == 1

    # Get & Update
    get_res = client.get(f"/api/projects/{project_id}")
    assert get_res.status_code == 200

    put_res = client.put(
        f"/api/projects/{project_id}",
        headers=headers,
        json={"project_name": "Marketing Website v2", "currency": "GBP"},
    )
    assert put_res.status_code == 200
    assert put_res.get_json()["project"]["project_name"] == "Marketing Website v2"
    assert put_res.get_json()["project"]["currency"] == "GBP"

    # Delete
    del_res = client.delete(f"/api/projects/{project_id}", headers=headers)
    assert del_res.status_code == 200
    assert client.get(f"/api/projects/{project_id}").status_code == 404


def test_project_ownership_isolation(app):
    client_a = app.test_client()
    client_b = app.test_client()

    register_user(client_a, "Alice", "alice@example.com")
    headers_a = get_csrf_headers(client_a)
    res_a = client_a.post(
        "/api/projects",
        headers=headers_a,
        json={
            "project_name": "Alice Private Project",
            "client_name": "Secret Client",
            "original_scope": "1. Five website pages\n2. Contact form",
        },
    )
    project_id = res_a.get_json()["project"]["id"]

    register_user(client_b, "Bob", "bob@example.com")
    headers_b = get_csrf_headers(client_b)

    assert client_b.get(f"/api/projects/{project_id}").status_code == 404
    assert client_b.put(
        f"/api/projects/{project_id}", headers=headers_b, json={"project_name": "Hijacked"}
    ).status_code == 404
    assert client_b.delete(f"/api/projects/{project_id}", headers=headers_b).status_code == 404
