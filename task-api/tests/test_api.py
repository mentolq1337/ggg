def register_and_login(client, email: str = "dev@example.com", password: str = "securepass1") -> str:
    client.post("/auth/register", json={"email": email, "password": password})
    login = client.post(
        "/auth/login",
        data={"username": email, "password": password},
    )
    assert login.status_code == 200
    return login.json()["access_token"]


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_register_login_and_crud_tasks(client):
    token = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}

    create = client.post("/tasks", json={"title": "Apply for internship", "description": "Norway"}, headers=headers)
    assert create.status_code == 201
    task_id = create.json()["id"]

    listing = client.get("/tasks", headers=headers)
    assert listing.status_code == 200
    assert len(listing.json()) == 1

    patch = client.patch(f"/tasks/{task_id}", json={"is_done": True}, headers=headers)
    assert patch.status_code == 200
    assert patch.json()["is_done"] is True

    delete = client.delete(f"/tasks/{task_id}", headers=headers)
    assert delete.status_code == 204


def test_tasks_are_isolated_between_users(client):
    token_a = register_and_login(client, "a@example.com")
    create = client.post("/tasks", json={"title": "Private"}, headers={"Authorization": f"Bearer {token_a}"})
    task_id = create.json()["id"]

    token_b = register_and_login(client, "b@example.com")
    forbidden = client.get(f"/tasks/{task_id}", headers={"Authorization": f"Bearer {token_b}"})
    assert forbidden.status_code == 404
