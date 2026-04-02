import logging
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, FastAPI, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from starlette.middleware.cors import CORSMiddleware

from auth import create_access_token, decode_access_token, hash_password, verify_password
from schemas import (
    AuthResponse,
    InviteRequest,
    LoginRequest,
    MemberRoleUpdateRequest,
    PublicUser,
    RegisterRequest,
    TodoListCreate,
    TodoListDetailResponse,
    TodoListResponse,
    TodoListUpdate,
    TodoTaskCreate,
    TodoTaskResponse,
    TodoTaskUpdate,
)


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)
users_collection = db.users
lists_collection = db.todo_lists
tasks_collection = db.todo_tasks


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def public_user_from_doc(user_doc: dict) -> PublicUser:
    return PublicUser(
        id=user_doc["id"],
        name=user_doc["name"],
        email=user_doc["email"],
        created_at=user_doc["created_at"],
    )


def get_membership(list_doc: dict, user_id: str) -> Optional[dict]:
    for member in list_doc.get("members", []):
        if member.get("user_id") == user_id and member.get("status") == "active":
            return member
    return None


async def activate_pending_invites(email: str, user_id: str, name: str) -> None:
    await lists_collection.update_many(
        {"members": {"$elemMatch": {"email": email, "status": "pending"}}},
        {
            "$set": {
                "members.$[member].user_id": user_id,
                "members.$[member].name": name,
                "members.$[member].status": "active",
                "updated_at": now_iso(),
            }
        },
        array_filters=[{"member.email": email, "member.status": "pending"}],
    )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    try:
        payload = decode_access_token(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token") from exc

    user = await users_collection.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    await activate_pending_invites(user["email"], user["id"], user["name"])
    return user


async def get_accessible_list(list_id: str, user: dict) -> dict:
    list_doc = await lists_collection.find_one({"id": list_id}, {"_id": 0})
    if not list_doc:
        raise HTTPException(status_code=404, detail="List not found")

    if list_doc["owner_id"] == user["id"]:
        return list_doc

    membership = get_membership(list_doc, user["id"])
    if not membership:
        raise HTTPException(status_code=403, detail="You do not have access to this list")
    return list_doc


def ensure_manager(list_doc: dict, user_id: str) -> dict:
    if list_doc["owner_id"] == user_id:
        return {"role": "owner"}
    membership = get_membership(list_doc, user_id)
    if membership and membership["role"] in {"owner", "admin"}:
        return membership
    raise HTTPException(status_code=403, detail="Only owners and admins can manage this list")


async def get_task_counts(list_ids: list[str]) -> dict:
    counts = {list_id: {"task_count": 0, "completed_count": 0} for list_id in list_ids}
    if not list_ids:
        return counts

    task_docs = await tasks_collection.find({"list_id": {"$in": list_ids}}, {"_id": 0, "list_id": 1, "completed": 1}).to_list(5000)
    for task in task_docs:
        counts[task["list_id"]]["task_count"] += 1
        if task.get("completed"):
            counts[task["list_id"]]["completed_count"] += 1
    return counts


async def build_list_response(list_doc: dict, current_user_id: str, include_tasks: bool = False):
    counts = await get_task_counts([list_doc["id"]])
    membership = get_membership(list_doc, current_user_id)
    current_role = "owner" if list_doc["owner_id"] == current_user_id else membership["role"]
    payload = {
        **list_doc,
        "current_user_role": current_role,
        "can_manage_members": current_role in {"owner", "admin"},
        **counts[list_doc["id"]],
    }
    if include_tasks:
        tasks = await tasks_collection.find({"list_id": list_doc["id"]}, {"_id": 0}).sort([("completed", 1), ("updated_at", -1)]).to_list(1000)
        payload["tasks"] = tasks
        return TodoListDetailResponse(**payload)
    return TodoListResponse(**payload)


async def create_personal_list_for_user(user: dict) -> None:
    created_at = now_iso()
    list_doc = {
        "id": str(uuid.uuid4()),
        "name": "My personal list",
        "description": "Your default workspace for day-to-day tasks.",
        "owner_id": user["id"],
        "created_at": created_at,
        "updated_at": created_at,
        "members": [
            {
                "user_id": user["id"],
                "email": user["email"],
                "name": user["name"],
                "role": "owner",
                "status": "active",
            }
        ],
    }
    await lists_collection.insert_one(dict(list_doc))

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Collaborative todo API is ready"}


@api_router.post("/auth/register", response_model=AuthResponse, status_code=201)
async def register(payload: RegisterRequest):
    existing_user = await users_collection.find_one({"email": payload.email.lower()}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="An account already exists for this email")

    created_at = now_iso()
    user_doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "email": payload.email.lower(),
        "password_hash": hash_password(payload.password),
        "created_at": created_at,
    }
    await users_collection.insert_one(dict(user_doc))
    await activate_pending_invites(user_doc["email"], user_doc["id"], user_doc["name"])
    await create_personal_list_for_user(user_doc)

    return AuthResponse(
        access_token=create_access_token(user_id=user_doc["id"], email=user_doc["email"], name=user_doc["name"]),
        user=public_user_from_doc(user_doc),
    )


@api_router.post("/auth/login", response_model=AuthResponse)
async def login(payload: LoginRequest):
    user = await users_collection.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    await activate_pending_invites(user["email"], user["id"], user["name"])
    return AuthResponse(
        access_token=create_access_token(user_id=user["id"], email=user["email"], name=user["name"]),
        user=public_user_from_doc(user),
    )


@api_router.get("/auth/me", response_model=PublicUser)
async def me(current_user: dict = Depends(get_current_user)):
    return public_user_from_doc(current_user)


@api_router.get("/lists", response_model=list[TodoListResponse])
async def get_lists(current_user: dict = Depends(get_current_user)):
    list_docs = await lists_collection.find(
        {
            "$or": [
                {"owner_id": current_user["id"]},
                {"members": {"$elemMatch": {"user_id": current_user["id"], "status": "active"}}},
            ]
        },
        {"_id": 0},
    ).sort([("updated_at", -1)]).to_list(200)

    counts = await get_task_counts([list_doc["id"] for list_doc in list_docs])
    response = []
    for list_doc in list_docs:
        membership = get_membership(list_doc, current_user["id"])
        current_role = "owner" if list_doc["owner_id"] == current_user["id"] else membership["role"]
        response.append(
            TodoListResponse(
                **list_doc,
                current_user_role=current_role,
                can_manage_members=current_role in {"owner", "admin"},
                **counts[list_doc["id"]],
            )
        )
    return response


@api_router.post("/lists", response_model=TodoListResponse, status_code=201)
async def create_list(payload: TodoListCreate, current_user: dict = Depends(get_current_user)):
    created_at = now_iso()
    list_doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "description": payload.description.strip(),
        "owner_id": current_user["id"],
        "created_at": created_at,
        "updated_at": created_at,
        "members": [
            {
                "user_id": current_user["id"],
                "email": current_user["email"],
                "name": current_user["name"],
                "role": "owner",
                "status": "active",
            }
        ],
    }
    await lists_collection.insert_one(dict(list_doc))
    return await build_list_response(list_doc, current_user["id"])


@api_router.get("/lists/{list_id}", response_model=TodoListDetailResponse)
async def get_list_detail(list_id: str, current_user: dict = Depends(get_current_user)):
    list_doc = await get_accessible_list(list_id, current_user)
    return await build_list_response(list_doc, current_user["id"], include_tasks=True)


@api_router.patch("/lists/{list_id}", response_model=TodoListResponse)
async def update_list(list_id: str, payload: TodoListUpdate, current_user: dict = Depends(get_current_user)):
    list_doc = await get_accessible_list(list_id, current_user)
    ensure_manager(list_doc, current_user["id"])
    updates = {key: value.strip() if isinstance(value, str) else value for key, value in payload.model_dump(exclude_none=True).items()}
    if not updates:
        return await build_list_response(list_doc, current_user["id"])
    updates["updated_at"] = now_iso()

    await lists_collection.update_one({"id": list_id}, {"$set": updates})
    updated_list = await lists_collection.find_one({"id": list_id}, {"_id": 0})
    return await build_list_response(updated_list, current_user["id"])


@api_router.post("/lists/{list_id}/invite", response_model=TodoListResponse)
async def invite_to_list(list_id: str, payload: InviteRequest, current_user: dict = Depends(get_current_user)):
    list_doc = await get_accessible_list(list_id, current_user)
    ensure_manager(list_doc, current_user["id"])
    invite_email = payload.email.lower()

    for member in list_doc.get("members", []):
        if member["email"] == invite_email:
            raise HTTPException(status_code=400, detail="This person is already in the list or has a pending invite")

    invited_user = await users_collection.find_one({"email": invite_email}, {"_id": 0})
    new_member = {
        "user_id": invited_user["id"] if invited_user else None,
        "email": invite_email,
        "name": invited_user["name"] if invited_user else invite_email,
        "role": payload.role,
        "status": "active" if invited_user else "pending",
    }

    await lists_collection.update_one(
        {"id": list_id},
        {"$push": {"members": new_member}, "$set": {"updated_at": now_iso()}},
    )
    updated_list = await lists_collection.find_one({"id": list_id}, {"_id": 0})
    return await build_list_response(updated_list, current_user["id"])


@api_router.patch("/lists/{list_id}/members/{member_user_id}", response_model=TodoListResponse)
async def update_member_role(
    list_id: str,
    member_user_id: str,
    payload: MemberRoleUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    list_doc = await get_accessible_list(list_id, current_user)
    if list_doc["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the owner can change roles")
    if member_user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="You already own this list")

    result = await lists_collection.update_one(
        {"id": list_id, "members.user_id": member_user_id},
        {"$set": {"members.$.role": payload.role, "updated_at": now_iso()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")

    updated_list = await lists_collection.find_one({"id": list_id}, {"_id": 0})
    return await build_list_response(updated_list, current_user["id"])


@api_router.delete("/lists/{list_id}/members/{member_user_id}", response_model=TodoListResponse)
async def remove_member(list_id: str, member_user_id: str, current_user: dict = Depends(get_current_user)):
    list_doc = await get_accessible_list(list_id, current_user)
    if list_doc["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the owner can remove members")
    if member_user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Owner cannot leave the list")

    result = await lists_collection.update_one(
        {"id": list_id, "members.user_id": member_user_id},
        {"$pull": {"members": {"user_id": member_user_id}}, "$set": {"updated_at": now_iso()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")

    updated_list = await lists_collection.find_one({"id": list_id}, {"_id": 0})
    return await build_list_response(updated_list, current_user["id"])


@api_router.post("/lists/{list_id}/tasks", response_model=TodoTaskResponse, status_code=201)
async def create_task(list_id: str, payload: TodoTaskCreate, current_user: dict = Depends(get_current_user)):
    list_doc = await get_accessible_list(list_id, current_user)
    if not get_membership(list_doc, current_user["id"]) and list_doc["owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="You do not have access to add tasks")

    created_at = now_iso()
    task_doc = {
        "id": str(uuid.uuid4()),
        "list_id": list_id,
        "title": payload.title.strip(),
        "description": payload.description.strip(),
        "completed": False,
        "created_by": current_user["id"],
        "created_at": created_at,
        "updated_at": created_at,
    }
    await tasks_collection.insert_one(dict(task_doc))
    await lists_collection.update_one({"id": list_id}, {"$set": {"updated_at": created_at}})
    return TodoTaskResponse(**task_doc)


@api_router.patch("/tasks/{task_id}", response_model=TodoTaskResponse)
async def update_task(task_id: str, payload: TodoTaskUpdate, current_user: dict = Depends(get_current_user)):
    task_doc = await tasks_collection.find_one({"id": task_id}, {"_id": 0})
    if not task_doc:
        raise HTTPException(status_code=404, detail="Task not found")
    await get_accessible_list(task_doc["list_id"], current_user)

    updates = {key: value.strip() if isinstance(value, str) else value for key, value in payload.model_dump(exclude_none=True).items()}
    if not updates:
        return TodoTaskResponse(**task_doc)
    updates["updated_at"] = now_iso()

    await tasks_collection.update_one({"id": task_id}, {"$set": updates})
    await lists_collection.update_one({"id": task_doc["list_id"]}, {"$set": {"updated_at": updates["updated_at"]}})
    updated_task = await tasks_collection.find_one({"id": task_id}, {"_id": 0})
    return TodoTaskResponse(**updated_task)


@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    task_doc = await tasks_collection.find_one({"id": task_id}, {"_id": 0})
    if not task_doc:
        raise HTTPException(status_code=404, detail="Task not found")
    await get_accessible_list(task_doc["list_id"], current_user)

    await tasks_collection.delete_one({"id": task_id})
    await lists_collection.update_one({"id": task_doc["list_id"]}, {"$set": {"updated_at": now_iso()}})
    return {"success": True}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ['CORS_ORIGINS'].split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()