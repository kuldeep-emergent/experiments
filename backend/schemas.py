from typing import List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class PublicUser(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    name: str
    email: EmailStr
    created_at: str


class AuthResponse(BaseModel):
    access_token: str
    user: PublicUser


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class MemberSummary(BaseModel):
    user_id: Optional[str] = None
    email: EmailStr
    name: str
    role: str
    status: str


class TodoListCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=220)


class TodoListUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    description: Optional[str] = Field(default=None, max_length=220)


class InviteRequest(BaseModel):
    email: EmailStr
    role: str = Field(pattern="^(admin|member)$")


class MemberRoleUpdateRequest(BaseModel):
    role: str = Field(pattern="^(admin|member)$")


class TodoTaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str = Field(default="", max_length=400)


class TodoTaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=160)
    description: Optional[str] = Field(default=None, max_length=400)
    completed: Optional[bool] = None


class TodoTaskResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    list_id: str
    title: str
    description: str
    completed: bool
    created_by: str
    created_at: str
    updated_at: str


class TodoListResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    name: str
    description: str
    owner_id: str
    created_at: str
    updated_at: str
    members: List[MemberSummary]
    current_user_role: str
    can_manage_members: bool
    task_count: int
    completed_count: int


class TodoListDetailResponse(TodoListResponse):
    tasks: List[TodoTaskResponse]