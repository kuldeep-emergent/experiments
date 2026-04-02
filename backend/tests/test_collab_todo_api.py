"""Core collaborative todo API regression tests."""

import os
import uuid

import pytest
import requests
from dotenv import load_dotenv


load_dotenv("/app/frontend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")

OWNER_EMAIL = "owner.69dd01f1@example.com"
OWNER_PASSWORD = "OwnerPass123!"
MEMBER_EMAIL = "member.69dd01f1@example.com"
MEMBER_PASSWORD = "MemberPass123!"


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _login(session: requests.Session, email: str, password: str) -> tuple[str, dict]:
    response = session.post(
        f"{BASE_URL.rstrip('/')}/api/auth/login",
        json={"email": email, "password": password},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == email
    assert isinstance(data["access_token"], str) and data["access_token"]
    return data["access_token"], data["user"]


@pytest.fixture(scope="session")
def api_base_url():
    if not BASE_URL:
        pytest.skip("REACT_APP_BACKEND_URL is not configured")
    return BASE_URL.rstrip("/")


@pytest.fixture
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture
def owner_auth(api_client):
    token, user = _login(api_client, OWNER_EMAIL, OWNER_PASSWORD)
    return {"token": token, "user": user}


@pytest.fixture
def member_auth(api_client):
    token, user = _login(api_client, MEMBER_EMAIL, MEMBER_PASSWORD)
    return {"token": token, "user": user}


# Auth and onboarding checks
def test_register_then_login_with_email_password(api_client, api_base_url):
    email = f"autotest.{uuid.uuid4().hex[:10]}@example.com"
    password = "AutoPass123!"
    name = "TEST Auto User"

    register_response = api_client.post(
        f"{api_base_url}/api/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert register_response.status_code == 201
    registered = register_response.json()
    assert registered["user"]["email"] == email
    assert registered["user"]["name"] == name

    login_response = api_client.post(
        f"{api_base_url}/api/auth/login",
        json={"email": email, "password": password},
    )
    assert login_response.status_code == 200
    logged_in = login_response.json()
    assert logged_in["user"]["email"] == email
    assert isinstance(logged_in["access_token"], str) and len(logged_in["access_token"]) > 20


def test_authenticated_me_returns_owner_profile(api_client, api_base_url, owner_auth):
    response = api_client.get(
        f"{api_base_url}/api/auth/me",
        headers=_auth_headers(owner_auth["token"]),
    )
    assert response.status_code == 200
    me = response.json()
    assert me["email"] == OWNER_EMAIL
    assert isinstance(me["id"], str) and me["id"]


# Lists, invite, and membership checks
def test_owner_create_and_update_list_then_get_detail(api_client, api_base_url, owner_auth):
    create_payload = {
        "name": f"TEST List {uuid.uuid4().hex[:6]}",
        "description": "initial description",
    }
    create_response = api_client.post(
        f"{api_base_url}/api/lists",
        json=create_payload,
        headers=_auth_headers(owner_auth["token"]),
    )
    assert create_response.status_code == 201
    created = create_response.json()
    assert created["name"] == create_payload["name"]
    assert created["current_user_role"] == "owner"
    list_id = created["id"]

    update_payload = {"name": f"{create_payload['name']} Updated", "description": "updated description"}
    update_response = api_client.patch(
        f"{api_base_url}/api/lists/{list_id}",
        json=update_payload,
        headers=_auth_headers(owner_auth["token"]),
    )
    assert update_response.status_code == 200
    updated = update_response.json()
    assert updated["name"] == update_payload["name"]

    get_response = api_client.get(
        f"{api_base_url}/api/lists/{list_id}",
        headers=_auth_headers(owner_auth["token"]),
    )
    assert get_response.status_code == 200
    detail = get_response.json()
    assert detail["description"] == update_payload["description"]
    assert isinstance(detail["tasks"], list)


def test_pending_invite_activates_after_signup(api_client, api_base_url, owner_auth):
    created = api_client.post(
        f"{api_base_url}/api/lists",
        json={"name": f"TEST Pending {uuid.uuid4().hex[:6]}", "description": "pending invite flow"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert created.status_code == 201
    list_id = created.json()["id"]

    pending_email = f"pending.{uuid.uuid4().hex[:10]}@example.com"
    invite_response = api_client.post(
        f"{api_base_url}/api/lists/{list_id}/invite",
        json={"email": pending_email, "role": "member"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert invite_response.status_code == 200
    invited = invite_response.json()
    pending_member = next(m for m in invited["members"] if m["email"] == pending_email)
    assert pending_member["status"] == "pending"

    register_response = api_client.post(
        f"{api_base_url}/api/auth/register",
        json={"name": "TEST Pending User", "email": pending_email, "password": "PendingPass123!"},
    )
    assert register_response.status_code == 201

    new_token = register_response.json()["access_token"]
    member_lists_response = api_client.get(
        f"{api_base_url}/api/lists",
        headers=_auth_headers(new_token),
    )
    assert member_lists_response.status_code == 200
    list_ids = [item["id"] for item in member_lists_response.json()]
    assert list_id in list_ids

    owner_detail_response = api_client.get(
        f"{api_base_url}/api/lists/{list_id}",
        headers=_auth_headers(owner_auth["token"]),
    )
    assert owner_detail_response.status_code == 200
    active_member = next(m for m in owner_detail_response.json()["members"] if m["email"] == pending_email)
    assert active_member["status"] == "active"
    assert isinstance(active_member["user_id"], str) and active_member["user_id"]


def test_owner_can_promote_member_role(api_client, api_base_url, owner_auth, member_auth):
    created = api_client.post(
        f"{api_base_url}/api/lists",
        json={"name": f"TEST Roles {uuid.uuid4().hex[:6]}", "description": "role management"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert created.status_code == 201
    list_id = created.json()["id"]

    invite_response = api_client.post(
        f"{api_base_url}/api/lists/{list_id}/invite",
        json={"email": MEMBER_EMAIL, "role": "member"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert invite_response.status_code == 200

    member_user_id = member_auth["user"]["id"]
    role_update_response = api_client.patch(
        f"{api_base_url}/api/lists/{list_id}/members/{member_user_id}",
        json={"role": "admin"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert role_update_response.status_code == 200
    updated = role_update_response.json()
    member_record = next(m for m in updated["members"] if m.get("user_id") == member_user_id)
    assert member_record["role"] == "admin"


def test_member_can_only_see_shared_lists(api_client, api_base_url, owner_auth, member_auth):
    private_list_response = api_client.post(
        f"{api_base_url}/api/lists",
        json={"name": f"TEST Private {uuid.uuid4().hex[:6]}", "description": "not shared"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert private_list_response.status_code == 201
    private_list_id = private_list_response.json()["id"]

    shared_list_response = api_client.post(
        f"{api_base_url}/api/lists",
        json={"name": f"TEST Shared {uuid.uuid4().hex[:6]}", "description": "shared"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert shared_list_response.status_code == 201
    shared_list_id = shared_list_response.json()["id"]

    invite_response = api_client.post(
        f"{api_base_url}/api/lists/{shared_list_id}/invite",
        json={"email": MEMBER_EMAIL, "role": "member"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert invite_response.status_code == 200

    member_lists = api_client.get(
        f"{api_base_url}/api/lists",
        headers=_auth_headers(member_auth["token"]),
    )
    assert member_lists.status_code == 200
    ids = [item["id"] for item in member_lists.json()]
    assert shared_list_id in ids
    assert private_list_id not in ids


# Task lifecycle checks
def test_member_task_crud_on_shared_list(api_client, api_base_url, owner_auth, member_auth):
    list_response = api_client.post(
        f"{api_base_url}/api/lists",
        json={"name": f"TEST Tasks {uuid.uuid4().hex[:6]}", "description": "task lifecycle"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert list_response.status_code == 201
    list_id = list_response.json()["id"]

    invite_response = api_client.post(
        f"{api_base_url}/api/lists/{list_id}/invite",
        json={"email": MEMBER_EMAIL, "role": "member"},
        headers=_auth_headers(owner_auth["token"]),
    )
    assert invite_response.status_code == 200

    create_task_response = api_client.post(
        f"{api_base_url}/api/lists/{list_id}/tasks",
        json={"title": "TEST task title", "description": "first draft"},
        headers=_auth_headers(member_auth["token"]),
    )
    assert create_task_response.status_code == 201
    task = create_task_response.json()
    assert task["title"] == "TEST task title"
    task_id = task["id"]

    edit_task_response = api_client.patch(
        f"{api_base_url}/api/tasks/{task_id}",
        json={"title": "TEST task edited", "description": "updated", "completed": True},
        headers=_auth_headers(member_auth["token"]),
    )
    assert edit_task_response.status_code == 200
    edited = edit_task_response.json()
    assert edited["title"] == "TEST task edited"
    assert edited["completed"] is True

    get_detail_response = api_client.get(
        f"{api_base_url}/api/lists/{list_id}",
        headers=_auth_headers(member_auth["token"]),
    )
    assert get_detail_response.status_code == 200
    task_ids = [item["id"] for item in get_detail_response.json()["tasks"]]
    assert task_id in task_ids

    delete_response = api_client.delete(
        f"{api_base_url}/api/tasks/{task_id}",
        headers=_auth_headers(member_auth["token"]),
    )
    assert delete_response.status_code == 200
    delete_payload = delete_response.json()
    assert delete_payload["success"] is True

    post_delete_detail = api_client.get(
        f"{api_base_url}/api/lists/{list_id}",
        headers=_auth_headers(member_auth["token"]),
    )
    assert post_delete_detail.status_code == 200
    post_delete_task_ids = [item["id"] for item in post_delete_detail.json()["tasks"]]
    assert task_id not in post_delete_task_ids
