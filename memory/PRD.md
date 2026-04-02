# PRD — JustDoIt

Last updated: 2026-04-02

## Original Problem Statement
create a todo app where people can collaborate

## User Choices
- Collaboration model: personal lists plus invite others to specific lists
- Authentication: email + password login
- Task scope: create, edit, delete, mark complete
- Roles: owner/admin and members
- Visual style: clean and minimal

## User Personas

### 1. Solo organizer
- Uses personal lists for daily planning
- Wants a clean, fast workspace without clutter

### 2. Team owner
- Creates lists for projects or campaigns
- Invites collaborators and controls permissions

### 3. Collaborator
- Works only on the lists shared with them
- Needs simple task editing and completion tools

## Core Requirements
- Email/password authentication
- Personal todo lists for each user
- Specific-list collaboration via invites
- Owner/admin/member role model
- Task create/edit/delete/complete flows
- Clean minimal dashboard UI
- Responsive layout with clear information hierarchy

## Architecture Decisions
- Frontend: React + React Router + Tailwind + Shadcn + Sonner + Framer Motion
- Backend: FastAPI + Motor + MongoDB
- Auth: JWT bearer token auth with bcrypt password hashing
- Data model: separate `users`, `todo_lists`, and `todo_tasks` collections
- Invitation model: pending invite by email activates automatically when that email signs up
- Response strategy: exclude Mongo `_id` from all returned documents
- Styling direction: Swiss / high-contrast minimal system from `/app/design_guidelines.json`
- Product name: JustDoIt

## What’s Been Implemented

### 2026-04-02
- Renamed the product branding to `jus2it` across the UI, browser title, and project documentation
- Renamed the product branding back to `JustDoIt` across the UI, browser title, and project documentation
- Added backend authentication helpers in `/app/backend/auth.py`
- Added Pydantic schemas in `/app/backend/schemas.py`
- Replaced starter API with collaborative todo backend in `/app/backend/server.py`
- Implemented register/login/current-user routes
- Implemented list creation, list detail, and list update routes
- Implemented invite flow with pending-to-active activation after signup
- Implemented owner role management and member removal
- Implemented task create, edit, complete, and delete routes
- Added frontend API helper in `/app/frontend/src/lib/api.js`
- Built auth screen, sidebar, and workspace components
- Added clean minimal dashboard styling and font setup
- Added implementation reference in `/app/memory/IMPLEMENTATION_PLAN.md`
- Added reusable test credentials in `/app/memory/test_credentials.md`
- Self-tested backend with real curl flows and frontend with Playwright screenshots
- External testing agent validated backend + frontend flows successfully
- Applied hardening fix for non-existent member removal returning 404
- Applied hardening fix to use strict `CORS_ORIGINS` env access

## Current Functional Scope
- Register and login with email/password
- Auto-created personal list on signup
- Create additional lists
- View all accessible lists
- Select a list and view its tasks/members
- Edit list name and description when allowed
- Invite collaborators to a specific list
- Pending invite becomes active after invited user signs up
- Owner can change collaborator role and remove collaborator
- Create, edit, complete, and delete tasks
- Toast feedback for key actions

## Prioritized Backlog

### P0 Remaining
- None for the selected MVP scope

### P1 Remaining
- Add inline form validation and field-level helper text
- Add search/filter for large task lists
- Add collaborator self-leave flow for non-owners
- Add loading/empty states for more edge-case actions

### P2 Remaining
- Due dates and priorities
- Task comments/activity log
- Email notifications for invites
- Archive completed tasks
- Mobile-specific layout refinements and gestures

## Next Tasks List
- Add task filters and sort controls
- Add stronger validation messaging for forms
- Add collaborator self-management flows
- Add optional due dates/priorities if requested
- Add analytics or activity history if the app grows into team usage

