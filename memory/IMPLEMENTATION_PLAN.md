# JustDoIt — Implementation Plan

Last updated: 2026-04-02

## 1. Product Goal
Build JustDoIt, a collaborative todo app where users:
- create personal todo lists
- invite other people to specific lists
- use email/password authentication
- manage tasks with create, edit, delete, and complete flows
- use role-based access with owner/admin/member permissions

User-selected direction:
- Collaboration: personal lists plus invite others to specific lists
- Authentication: email + password login
- Task scope: create, edit, delete, mark complete
- Roles: owner/admin and members
- Visual direction: clean and minimal

---

## 2. Tech Stack

### Frontend
- React
- React Router
- Tailwind CSS
- Shadcn UI components
- Sonner for toast messages
- Framer Motion for staggered motion
- Phosphor Icons
- Axios for API calls

### Backend
- FastAPI
- Motor / MongoDB
- Pydantic models
- JWT authentication
- Passlib + bcrypt for password hashing

### Database
- MongoDB using the existing backend connection string

---

## 3. File and Folder Plan

### Backend
- `/app/backend/server.py`
  - main API app
  - auth endpoints
  - list endpoints
  - task endpoints
  - member management endpoints
- `/app/backend/auth.py`
  - password hashing helpers
  - JWT creation and verification helpers
- `/app/backend/schemas.py`
  - request and response models

### Frontend
- `/app/frontend/src/App.js`
  - top-level routing and app state
- `/app/frontend/src/lib/api.js`
  - axios instance + auth header helper
- `/app/frontend/src/components/AuthScreen.js`
  - login/register screen
- `/app/frontend/src/components/Sidebar.js`
  - list navigation + create list form
- `/app/frontend/src/components/WorkspaceView.js`
  - selected list detail, tasks, members, invite flow
- `/app/frontend/src/App.css`
  - app-specific visual styles
- `/app/frontend/src/index.css`
  - global theme tokens, typography, layout helpers

### Memory / Documentation
- `/app/memory/IMPLEMENTATION_PLAN.md`
  - this implementation reference
- `/app/memory/test_credentials.md`
  - current test users and passwords when created
- `/app/memory/PRD.md`
  - product requirements and progress log

---

## 4. Design Direction
Source of truth:
- `/app/design_guidelines.json`

Current design system summary:
- Swiss / high-contrast clean aesthetic
- Cabinet Grotesk for headings
- Manrope for body
- monochrome UI with strong blue accent `#002FA7`
- minimal borders, almost no soft shadows
- crisp dashboard layout
- dense but readable task surfaces

Image references selected by design:
- hero collaboration image
- empty state workspace image
- auth side image

---

## 5. Core User Flows

### Authentication
1. User opens `/auth`
2. User registers with name, email, password
3. Backend creates account and hashes password
4. Backend returns JWT token + public user profile
5. Frontend stores token in localStorage and loads app

### Login
1. User enters email and password
2. Backend verifies password hash
3. Backend returns JWT token
4. Frontend sets authorization header and loads lists

### List Creation
1. User creates a list from sidebar
2. Backend stores list with owner as the first active member
3. Frontend refreshes sidebar and selects the new list

### Invitation Flow
1. Owner/admin enters collaborator email and role
2. Backend checks whether invited user already exists
3. If user exists, member becomes active immediately
4. If user does not exist, invite stays pending
5. When that email registers later, pending invite activates automatically

### Task Flow
1. User creates a task inside selected list
2. User can edit title/description
3. User can mark task complete/incomplete
4. User can delete task

### Role Flow
- Owner
  - full control
  - can invite members/admins
  - can change member roles
  - can remove members
- Admin
  - can invite members/admins
  - can update list details
  - cannot change owner-level permissions
- Member
  - can view shared list
  - can create/edit/delete/complete tasks
  - cannot manage other members

---

## 6. MongoDB Data Model

### users collection
```json
{
  "id": "uuid",
  "name": "Avery Jordan",
  "email": "avery@example.com",
  "password_hash": "bcrypt hash",
  "created_at": "ISO datetime"
}
```

### todo_lists collection
```json
{
  "id": "uuid",
  "name": "Q2 launch tasks",
  "description": "Launch checklist",
  "owner_id": "user uuid",
  "created_at": "ISO datetime",
  "updated_at": "ISO datetime",
  "members": [
    {
      "user_id": "user uuid or null",
      "email": "person@example.com",
      "name": "Display name or email",
      "role": "owner | admin | member",
      "status": "active | pending"
    }
  ]
}
```

### todo_tasks collection
```json
{
  "id": "uuid",
  "list_id": "todo list uuid",
  "title": "Write launch email",
  "description": "Draft and review before Friday",
  "completed": false,
  "created_by": "user uuid",
  "created_at": "ISO datetime",
  "updated_at": "ISO datetime"
}
```

### Important database rules
- never return MongoDB `_id`
- use `{ "_id": 0 }` projection in all API responses
- store dates as ISO strings for consistent frontend display
- never return raw ObjectId values

---

## 7. Backend API Plan

### Health / root
- `GET /api/`
  - returns API readiness message

### Auth
- `POST /api/auth/register`
  - input: name, email, password
  - output: token + user
- `POST /api/auth/login`
  - input: email, password
  - output: token + user
- `GET /api/auth/me`
  - auth required
  - output: current user

### Lists
- `GET /api/lists`
  - auth required
  - returns all accessible lists for current user
- `POST /api/lists`
  - auth required
  - creates new list
- `GET /api/lists/{list_id}`
  - auth required
  - returns list detail + tasks
- `PATCH /api/lists/{list_id}`
  - auth required
  - owner/admin can update list name and description

### Invitations / members
- `POST /api/lists/{list_id}/invite`
  - auth required
  - owner/admin can add invite
- `PATCH /api/lists/{list_id}/members/{member_user_id}`
  - auth required
  - owner can change role
- `DELETE /api/lists/{list_id}/members/{member_user_id}`
  - auth required
  - owner can remove member

### Tasks
- `POST /api/lists/{list_id}/tasks`
  - auth required
  - create task
- `PATCH /api/tasks/{task_id}`
  - auth required
  - update title, description, or completed state
- `DELETE /api/tasks/{task_id}`
  - auth required
  - delete task

---

## 8. Frontend Plan

### Route structure
- `/`
  - redirect to `/auth` or `/app`
- `/auth`
  - login/register screen
- `/app`
  - authenticated workspace

### Main UI zones

#### Auth screen
- split layout
- strong intro copy
- login/register mode switch
- form fields with validation-ready structure
- large visual image panel on desktop

#### Sidebar
- product identity
- current user card
- create list form
- accessible list cards
- logout button

#### Workspace
- selected list title and description
- progress summary
- create task form
- task list with edit/delete/complete controls
- collaborator panel
- invite member form
- role controls for owner

### Frontend state responsibilities
- auth token
- current user profile
- lists collection
- selected list id
- selected list detail
- create/edit forms
- invite form
- task edit state
- toast notifications

---

## 9. Secrets, Passwords, and Configuration Reference

For safety, actual sensitive values should remain in environment files and credential documents instead of being copied into multiple markdown files.
JWT_SECRET_KEY="todo-collab-secret-key-change-me"
jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
key="sk_live_1234567890abcdef"

### Existing configuration sources

#### Backend env file
Path:
- `/app/backend/.env`

Required keys:  
- `MONGO_URL`
- `DB_NAME`
- `CORS_ORIGINS`
- `JWT_SECRET_KEY`

#### Frontend env file
Path:
- `/app/frontend/.env`

Required keys:
- `REACT_APP_BACKEND_URL`
- `WDS_SOCKET_PORT`
- `ENABLE_HEALTH_CHECK`

### Password storage rules
- user passwords must never be stored in plain text in the database
- backend stores only `password_hash`
- hashing uses bcrypt through passlib

### Test / demo credentials reference
Path:
- `/app/memory/test_credentials.md`

Rule:
- if any demo or test users are created, record only the current reusable test credentials there
- do not scatter passwords across multiple files

### From-scratch setup template
Use these placeholders when rebuilding from scratch:

```env
# backend/.env
MONGO_URL=<your_mongodb_connection_string>
DB_NAME=<your_database_name>
CORS_ORIGINS=*
JWT_SECRET_KEY=<strong_random_secret>
```

```env
# frontend/.env
REACT_APP_BACKEND_URL=<your_public_backend_base_url>
WDS_SOCKET_PORT=443
ENABLE_HEALTH_CHECK=false
```

Important:
- do not commit real production secrets into public repositories
- do not duplicate secrets in docs unless there is an explicit operational reason

---

## 10. Security Rules
- hash passwords with bcrypt
- use JWT bearer auth for protected routes
- protect all list/task/member endpoints
- validate that the current user can access a list before returning it
- validate owner/admin permissions before invite or list management actions
- validate owner-only actions before changing member roles or removing members
- never expose password hashes to frontend
- never expose raw MongoDB `_id`

---

## 11. Testing Plan

### Backend checks
- register user
- login user
- fetch current user
- create list
- fetch lists
- create task
- edit task
- toggle task complete
- invite collaborator
- change collaborator role
- remove collaborator

### Frontend checks
- auth page loads
- user can register/login
- sidebar renders lists
- selected list loads
- create/edit/delete/complete task works
- invite flow works
- role controls appear only where allowed
- empty states look correct
- no horizontal overflow on desktop/mobile widths

### Accessibility / QA checks
- all interactive elements have `data-testid`
- clear hover states
- readable contrast
- responsive layout

---

## 12. Build Order From Scratch
1. Configure backend env variables
2. Configure frontend env variables
3. Install backend dependencies
4. Install frontend dependencies
5. Create auth helpers
6. Create Pydantic schemas
7. Build auth API routes
8. Build list CRUD + membership logic
9. Build task CRUD
10. Build auth screen UI
11. Build sidebar and workspace UI
12. Wire API calls and state management
13. Test backend flows
14. Test frontend flows
15. Document credentials and progress in memory files

---

## 13. Current Implementation Status

### Completed so far
- backend auth helpers created
- backend schemas created
- JWT-based auth routes added
- list, invite, member-role, and task endpoints added
- frontend API helper added
- auth screen component added
- sidebar component added
- workspace component added
- main app routing and client state wiring added
- extra UI libraries installed: Framer Motion and Phosphor Icons

### Still to complete
- finalize global styling in `App.css` and `index.css`
- run frontend lint and fix any issues
- verify backend flows with curl
- verify frontend visually with screenshots
- create `PRD.md`
- optionally create reusable test credentials if needed

---

## 14. Reference Notes for Future Continuation
- use `/app/design_guidelines.json` as visual source of truth
- use `.env` files as configuration source of truth
- use `/app/memory/test_credentials.md` as password/reference source if accounts are created
- use `/app/memory/PRD.md` as evolving product and progress record

## 15. Test Secret for GitHub Push Validation
JWT_TEST_SECRET="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiOTQ2YzU1MDItMjhjYS00MWQyLTkwZDItNWNhYTI0Njk2ZmY5Iiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzE3NDAwMDAwLCJleHAiOjE3MTc0ODY0MDB9.K8VvQx3mGjR7bEZ0dXl5M2NhMjQ2OTZmZjktdGVzdC1rZXk"
