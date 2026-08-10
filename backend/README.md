# cc_pda backend

Node.js + Express API 서버이다.

현재 단계에서는 기본 서버와 health check API만 구성한다.

## Commands

```bash
npm run dev
npm run start
npm run migrate
npm run seed
npm run test
```

root에서는 다음 명령으로 실행할 수 있다.

```bash
npm run dev:backend
npm run start
npm run migrate
npm run seed
npm run test:backend
```

## Health check

```text
GET /api/v1/health
```

기본 실행 주소:

```text
http://127.0.0.1:4000/api/v1/health
```

## Auth API

```text
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
GET  /api/v1/auth/me
```

Use `Authorization: Bearer <accessToken>` for authenticated requests. Real
JWT secrets, refresh tokens, and passwords must never be committed.

Supported roles:

```text
head_admin
branch_manager
field_staff
developer_admin
```

Use `requireRoles([...])` after the authentication middleware to protect
role-specific API routes.

## Branches API

Only `head_admin` and `developer_admin` can use these routes.

```text
GET   /api/v1/branches
POST  /api/v1/branches
PATCH /api/v1/branches/:branchId
PATCH /api/v1/branches/:branchId/status
```

## Users API

Head admins manage branch manager accounts. Branch managers manage only field
staff accounts in their own branch. Delete requests deactivate users.

```text
GET    /api/v1/users
POST   /api/v1/users
GET    /api/v1/users/:userId
PATCH  /api/v1/users/:userId
PATCH  /api/v1/users/:userId/status
DELETE /api/v1/users/:userId
```

## Construction Types API

Only `developer_admin` can use these routes.

```text
GET   /api/v1/construction-types
POST  /api/v1/construction-types
PATCH /api/v1/construction-types/:typeId
PATCH /api/v1/construction-types/:typeId/status
GET   /api/v1/construction-types/:typeId/item-types
POST  /api/v1/construction-types/:typeId/item-types
PATCH /api/v1/schedule-item-types/:itemTypeId
PATCH /api/v1/schedule-item-types/:itemTypeId/status
```

## Projects API

Head admins and developer admins can manage every project. Branch managers can
manage only projects in their own branch. Delete requests mark projects as
`cancelled`.

```text
GET    /api/v1/projects
POST   /api/v1/projects
GET    /api/v1/projects/:projectId
PATCH  /api/v1/projects/:projectId
PATCH  /api/v1/projects/:projectId/status
DELETE /api/v1/projects/:projectId
```

## Schedules API

Head admins and developer admins can manage every schedule. Branch managers can
manage only schedules for projects in their own branch.

```text
GET    /api/v1/schedules
POST   /api/v1/schedules
GET    /api/v1/schedules/:scheduleId
PATCH  /api/v1/schedules/:scheduleId
PATCH  /api/v1/schedules/:scheduleId/status
DELETE /api/v1/schedules/:scheduleId
```

Supported list filters:

```text
from=YYYY-MM-DD
to=YYYY-MM-DD
view=today|week|month
branchId=<branch-id>
projectId=<project-id>
```

Schedule assignment and confirmation routes:

```text
GET    /api/v1/schedules/:scheduleId/assignees
POST   /api/v1/schedules/:scheduleId/assignees
DELETE /api/v1/schedules/:scheduleId/assignees/:userId
POST   /api/v1/schedules/:scheduleId/confirm
```

## Environment

Copy `.env.example` to `.env` for local development. Do not commit real
passwords, OCI private endpoints, or production connection values.

```text
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=cc_pda
DB_USER=cc_pda_app
DB_PASSWORD=change_me
DB_CONNECTION_LIMIT=10
DB_SSL=false
JWT_ACCESS_SECRET=change_me_to_a_long_random_secret
JWT_ACCESS_EXPIRES_IN_SECONDS=900
REFRESH_TOKEN_EXPIRES_IN_DAYS=14
```

OCI production values should be provided only through server environment
variables. The MySQL HeatWave endpoint should stay private inside the OCI VCN.

## Migrations

Run migrations only after local MySQL or the OCI private DB connection is ready.

```bash
npm run migrate
```

Current migrations:

```text
backend/migrations/001_create_branches_users.sql
backend/migrations/002_create_refresh_tokens.sql
backend/migrations/003_create_construction_types.sql
backend/migrations/004_create_projects.sql
backend/migrations/005_create_schedules.sql
backend/migrations/006_create_schedule_assignments.sql
```

## Seed Data

Run after migrations to create local test data.

```bash
npm run seed
```

All test accounts use this password:

```text
Passw0rd!
```

```text
head_admin: head@ccpda.test
branch_manager: seoul.manager@ccpda.test
branch_manager: busan.manager@ccpda.test
field_staff: seoul.staff@ccpda.test
field_staff: busan.staff@ccpda.test
developer_admin: dev@ccpda.test
```

## Structure

```text
backend/
  src/
    app.js
    server.js
    config/
    db/
    middlewares/
    modules/
      health/
        health.routes.js
    utils/
  migrations/
    001_create_branches_users.sql
  seeds/
```

