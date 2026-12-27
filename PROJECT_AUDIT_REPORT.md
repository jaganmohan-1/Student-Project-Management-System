# ProjectHub Audit Report

**Audit date:** 2026-12-15  
**Scope:** Local source, configuration, migrations, build, available automated tests, and local browser/runtime checks. No external systems or production databases were contacted.

## Executive summary

The client production build succeeds and the API starts, but the project is **not production-ready**. PostgreSQL is unavailable locally. The original migration history is SQLite, so a separate PostgreSQL baseline and matching schema copy have now been added without modifying or applying the original history. Database-backed workflows and persistence remain unverified and must not be declared operational.

Twelve focused automated tests pass. They cover authentication behavior, CORS, error responses, rate limiting, and upload validation. Confirmed security defects addressed in this audit include public role escalation to faculty, permissive hosting-provider CORS, insufficient upload validation, missing auth throttling, and unsafe HTML construction in the legacy page.

Important incomplete features remain: tasks, milestones, and people are browser-local; no database seed script exists; faculty do not have a database-backed listing of student projects; there are no task, notification, admin, or profile-edit APIs; and four high-severity Prisma CLI dependency advisories remain because the available fix requires a major Prisma upgrade.

## Audit plan and approach

1. Inventory source/configuration and map frontend, API, and database behavior.
2. Inspect authentication, authorization, project routes, file handling, schema, migrations, and deployment configuration.
3. Run safe local tests, schema/build checks, dependency audit, endpoint probes, and responsive browser checks.
4. Fix confirmed defects that could be validated without altering database history or user data.
5. Record evidence, limitations, and blocked checks here.

**Safety decisions:** Did not inspect secret values, reset or migrate a database, use real user records for test writes, upgrade Prisma across a major version, commit, or push.

## 1. Project architecture

- React 19 and Vite frontend in `client/`; React Router handles landing, auth, and workspace routes.
- Express 5 API in `server/src/`; `/api/auth` and `/api/projects` are mounted in the server entry point.
- Prisma models are in `server/prisma/schema.prisma`.
- `backend/server.js` and `front end/` are legacy starter code and are not used by the root workspace scripts.
- Landing and workspace components use a warm light palette with navy/blue accents. No dark-mode implementation was found.

## 2. Technologies used

| Area | Technologies |
|---|---|
| Client | React 19, Vite 7, React Router 7, lucide-react |
| API | Node.js, Express 5, Zod, Helmet, CORS, cookie-parser |
| Authentication | bcrypt, jsonwebtoken, HTTP-only cookies, express-rate-limit |
| Data layer | Prisma 6.19.3, PostgreSQL-configured schema |
| Email | Nodemailer and node-cron |
| Tests | Node.js built-in `node:test`; no React Testing Library, Vitest/Jest, Supertest, or Playwright test suite is configured |

Installed direct dependency versions were inspected with `npm ls --depth=0 --workspaces`. Safe lockfile updates were applied for available compatible dependency fixes; see the security section for unresolved advisories.

## 3. Database structure

The Prisma schema contains `User`, `Profile`, `Project`, `ProjectUpdate`, `ProjectComment`, `ProjectFile`, `FacultyReview`, and `ProjectReminder`. Relations and cascade rules, primary/unique keys, and several indexes are declared in the schema.

Important gaps:

- There is no `Task`, `Notification`, `Technology`, or normalized team-membership model.
- Project members are stored as a JSON string on `Project`; they are not user-linked records.
- `server/prisma/dev.db` exists as an ignored local SQLite file.
- The original SQLite migration history remains under `server/prisma/migrations/`; the app's Prisma scripts now use the separate PostgreSQL schema/history under `server/prisma/postgresql/`.
- The PostgreSQL schema copy matches the existing schema, and its initial migration SQL exactly matches Prisma's generated diff.
- Foreign keys, CRUD, transactions, connection pooling behavior, and persistence across restarts were not exercised because PostgreSQL was unreachable.
- The current health endpoint is a liveness check; it returns 200 even when the database is unavailable.

## 4. Authentication test results

The final `npm test` run passed all 12 tests. The test server used a temporary, isolated development-user file and did not modify the existing local account store.

| Test | Expected | Actual | Result |
|---|---|---|---|
| Register a valid student | 201, student profile, session cookie | 201; HTTP-only, SameSite=Lax cookie; no password hash in response | PASS |
| Attempt faculty registration by supplying `role: FACULTY` | Public registration must not grant faculty | Account was created as `STUDENT` | PASS |
| Duplicate email | 409 | 409 | PASS |
| Empty/invalid fields, invalid email, weak password | 400 validation response | 400 | PASS |
| Register without `JWT_SECRET` | Fail before creating an account | 503; subsequent login found no account | PASS |
| Correct login | 200 and session cookie | 200 | PASS |
| Incorrect/nonexistent account login | Generic 401 | 401 | PASS |
| Missing, malformed, expired, and tampered JWT | 401 | 401 | PASS |
| Logout | Clear the browser cookie | Cookie-clearing response sent; 204 | PASS |
| Repeated login attempts | Throttle requests | 429 after the configured limit | PASS |
| Password-confirmation mismatch | Validate matching confirmation | NOT IMPLEMENTED: registration has no confirmation field |
| Password reset / refresh token | Supported, or report absent | NOT IMPLEMENTED |

Logout clears the browser cookie; there is no server-side JWT revocation/denylist, so a separately copied token remains valid until expiry.

## 5. Authorization test results

| Check | Expected | Actual | Result |
|---|---|---|---|
| Public registration and role claims | User cannot self-assign elevated role | Registration now always assigns `STUDENT`; faculty account creation is operator-only | PASS |
| Protected `/api/auth/me` without/with invalid token | 401 | 401 | PASS |
| Project API without a database | Explicit unavailable response | Authenticated request returns 503; covered by test | PASS |
| Faculty review API with student/faculty roles | Only faculty can submit reviews | A role check exists in the route, but DB-backed authorization was not exercised | BLOCKED |
| Student access to another owner's project | Denied | Ownership checks exist in project routes; DB-backed IDOR tests could not run | BLOCKED |
| Admin authorization/settings | Admin-only access | No `ADMIN` role workflow or admin routes were found | NOT IMPLEMENTED |
| Faculty project assignment/scope | Faculty see only assigned projects | No assignment model or faculty project-list endpoint; list endpoint is owner-scoped | NOT IMPLEMENTED |

Faculty accounts require a system operator to provision them. The application does not currently provide that provisioning interface.

## 6. Database migration results

| Check | Expected | Actual | Result |
|---|---|---|---|
| Prisma schema validation | Both schema files validate and match | Both validate; Prisma reports an empty diff between their data models | PASS |
| PostgreSQL baseline generation | SQL matches the PostgreSQL schema | Prisma-generated SQL exactly matches `server/prisma/postgresql/migrations/20261215120500_initial/migration.sql` | PASS |
| Baseline SQL execution | Tables and key constraints can be created | Executed in isolated in-memory PGlite; verified all 8 tables, unique and foreign-key constraints, and cascade deletion | PASS (not live PostgreSQL) |
| Prisma Client generation | Generated client matches PostgreSQL schema | Prisma Client 6.19.3 generated successfully from the PostgreSQL schema | PASS |
| Database connection | Reachable PostgreSQL | `P1001`, cannot reach `localhost:5432` | BLOCKED |
| Migration status / fresh initialization | PostgreSQL baseline applies on an empty DB | Baseline SQL executes in PGlite; live status/application with Prisma is blocked by `P1001`. Original migration lock still says `sqlite` and its SQL contains SQLite constructs (`PRAGMA`, `DATETIME`, `BLOB`) | BLOCKED |
| Data persistence and relationships | CRUD survives backend restart | PGlite schema/constraint smoke test only; no real PostgreSQL or API persistence test | BLOCKED |
| Rollback/recovery | Documented safe process | No rollback/recovery procedure was found | NOT TESTED |

No PostgreSQL service/client, Docker, or WSL distribution is available in this environment. The PGlite check executes the saved SQL against an isolated in-memory PostgreSQL-compatible engine; it does not substitute for a live PostgreSQL server or `prisma migrate deploy`. The original SQLite migration files and local DB were not edited. The new PostgreSQL baseline was not applied; it is intended only for a new, empty PostgreSQL database. Existing databases require a reviewed migration-adoption plan.

## 7. Seed data results

- No Prisma seed script or repeatable seed command exists.
- No development dataset matching the requested 10 students, 3 faculty, 15 projects, tasks, reviews, and notifications was created.
- The schema has no task or notification entities, so this dataset cannot be represented fully without schema/API work.
- Result: **NOT IMPLEMENTED**. No production credentials or seed data were added.

## 8. CRUD test results

| Feature | Implementation observed | Test result |
|---|---|---|
| Project create/read/update/delete | API routes exist; project ownership is used for project list/update/delete | BLOCKED: PostgreSQL unavailable |
| Project updates/comments | API routes exist | BLOCKED: PostgreSQL unavailable |
| File metadata/upload | API route exists; validation helper tested independently | Validation PASS; database persistence BLOCKED |
| Faculty review | API routes exist | BLOCKED: PostgreSQL unavailable; faculty listing/owner-view issues remain |
| Tasks | Browser `localStorage` only | NOT IMPLEMENTED as persistent API/DB CRUD |
| Milestones | Browser `localStorage` only | NOT IMPLEMENTED as persistent API/DB CRUD |
| People/invitations | Browser `localStorage` only | NOT IMPLEMENTED as persistent API/DB CRUD |
| Notifications | Static “No new notifications” UI | NOT IMPLEMENTED |
| Profile editing/password change | Profile is displayed read-only in settings | NOT IMPLEMENTED |

The application currently contains localStorage-only work queues, reviews, milestones, and people data. These are not database persistence and will not sync between users or devices.

## 9. API endpoint inventory

All `/api/projects` routes require authentication and a configured database. The listed database-backed responses are inferred from route handlers and were not integration-tested against PostgreSQL.

| Endpoint | Success response | Other expected statuses |
|---|---|---|
| `GET /api/health` | `200 { status, service }` | Liveness only; does not prove DB readiness |
| `POST /api/auth/register` | `201 { user }` | `400`, `409`, `429`, `503` |
| `POST /api/auth/login` | `200 { user }` | `400`, `401`, `429`, `503` |
| `POST /api/auth/logout` | `204` | — |
| `GET /api/auth/me` | `200 { user }` | `401` |
| `GET /api/projects/preferences` | `200 { daysBefore }` | `401`, `404`, `503` |
| `PUT /api/projects/preferences` | `200 { daysBefore }` | `400`, `401`, `404`, `503` |
| `GET /api/projects` | `200 { projects }` | `401`, `503` |
| `POST /api/projects` | `201 { project }` | `400`, `401`, `503` |
| `PUT /api/projects/:projectId` | `200 { project }` | `400`, `401`, `404`, `503` |
| `DELETE /api/projects/:projectId` | `204` | `401`, `404`, `503` |
| `GET/POST /api/projects/:projectId/updates` | `200 { updates }` / `201 { update }` | `400`, `401`, `404`, `503` |
| `GET/POST /api/projects/:projectId/comments` | `200 { comments }` / `201 { comment }` | `400`, `401`, `403`, `404`, `503` |
| `GET/POST /api/projects/:projectId/files` | `200 { files }` / `201 { file }` | `400`, `401`, `403`, `404`, `413`, `503` |
| `GET/POST /api/projects/:projectId/reviews` | `200 { review }` / `201 { review }` | `400`, `401`, `403`, `404`, `503` |

There are no task, notification, admin, profile-update, password-change, file-download, or faculty project-list endpoints.

## 10. Frontend test results

- Landing page and registration page were opened in the integrated browser.
- Registration form rendered with required fields, the faculty selector was removed, and the operator-provisioning note appeared.
- No browser page errors were observed on the registration route.
- Auth/API components were exercised via the automated HTTP tests; authenticated dashboard interactions could not be exercised end-to-end because the local database is down.
- The header's global workspace search has no search behavior; notifications are a placeholder.
- Several pages read localStorage synchronously without handling malformed stored JSON; this can break rendering if the browser data is corrupted.

Result: **PARTIAL**. No full component or E2E suite exists.

## 11. Security audit results

### Changes made

- Public registration now ignores client role claims and always creates students.
- Added independent in-memory rate limits for registration and login (10 requests per 15 minutes per process/IP).
- CORS now allows only explicit configured/local origins; wildcard Netlify/Vercel subdomains were removed.
- Production startup now rejects missing, placeholder, or shorter-than-32-character JWT secrets.
- Auth endpoints fail with 503 before writing a user when JWT configuration is absent.
- Malformed client JSON returns a generic 400 without logging the submitted body; oversized bodies return 413.
- Uploads now accept only PDF, PNG, JPEG, or WebP up to 10 MiB, validate filename/path characters, strict base64, declared size, MIME/extension match, and file signature. The API body limit is 14 MiB.
- The legacy `front end/script.js` now renders user-provided strings with text nodes rather than `innerHTML`.
- Updated compatible dependency versions with `npm audit fix`; aligned Prisma Client/CLI at 6.19.3.

### Remaining risks

- `npm audit` reports **4 high-severity advisories** in Prisma CLI transitive dependencies (`deepmerge-ts` and `effect`). The available automated fix requires a breaking Prisma 7 upgrade; it was not forced without a working DB and migration validation.
- The rate limiter uses its default process-local store; multi-instance deployments need a shared store.
- JWTs are not revocable server-side; logout clears the cookie only.
- Faculty authorization/scope is incomplete: a faculty role can review any project ID, and there is no assignment model.
- File bytes are stored in the database; no malware scanning or external object storage is configured. Upload persistence/download was not tested.
- The legacy `backend/server.js` is an unauthenticated mock API. It is not started by current workspace scripts and should not be deployed.
- There is no full CSRF-token flow. Cookies use `SameSite=Lax`; cross-origin requests are restricted by exact CORS allowlisting.
- No external target was tested.

## 12. Responsive testing results

Landing and registration layouts were inspected at 360, 390, 768, 1024, 1366, and 1920 CSS pixels. The registration page had no horizontal overflow at any measured width. The landing page was also checked at these widths with no overflow observed. The registration route produced no browser page errors.

Dashboard, project, task, and faculty layouts could not be interactively tested at these widths because an authenticated database-backed workspace was unavailable. Result: **PARTIAL**.

## 13. Performance results

Production build output:

- JavaScript: 353.12 kB minified, 105.41 kB gzip.
- CSS: 69.76 kB minified, 12.05 kB gzip.
- HTML: 0.55 kB, 0.33 kB gzip.

No API latency under load, memory, large-project-list, query-plan, image-loading, or animation-frame profiling was performed. There is no pagination; project listing currently fetches all projects for the owner.

## 14. Production build results

| Check | Result | Evidence |
|---|---|---|
| Frontend production build | PASS | `npm run build`; Vite completed successfully |
| Prisma schema validation | PASS | Both `server/prisma/schema.prisma` and `server/prisma/postgresql/schema.prisma` validate |
| PostgreSQL schema/migration comparison | PASS | Schema diff is empty; saved baseline SQL exactly matches Prisma-generated SQL |
| Baseline SQL smoke test | PASS (isolated) | PGlite executed the migration and verified 8 tables, unique/FK constraints, and cascade deletion; not a live PostgreSQL test |
| Prisma Client generation | PASS | `npm --workspace server run db:generate` |
| Automated tests | PASS | `npm test`; 12 passed, 0 failed |
| API liveness | PASS | `GET http://localhost:3000/api/health` returned 200 |
| Frontend HTTP | PASS | `http://127.0.0.1:5173/register` returned 200 |
| Database connectivity/migrations | BLOCKED | PostgreSQL at localhost:5432 unreachable (`P1001`) |

## 15. GitHub readiness

- `.gitignore` excludes `.env`, `server/.env`, local dev account JSON, SQLite DB, `node_modules`, and build output.
- Environment variable names were checked without reading values. Secret values were not exposed.
- `.env.example` uses development-only values aligned with the Docker Compose service.
- The repository has no commits; `git log` reports that the branch has no commits, and `git ls-files` is empty. The whole project is currently untracked, so tracked-file and history/secret review was not possible.
- No commit or push was created.

## 16. Deployment readiness

The Vercel/Netlify frontend configuration, a dedicated PostgreSQL baseline for a new empty database, and a health endpoint exist. Deployment is **BLOCKED** pending:

1. A verified reachable PostgreSQL database and tested application of the new baseline/migrations; any existing database needs a separate reviewed adoption plan.
2. Tested backups and recovery.
3. Task/team/review persistence and faculty project assignment.
4. Production-specific CORS URL, strong JWT secret, SMTP, and file storage configuration.
5. A production API deployment and verified frontend-to-API integration.

The deployment guide now warns against applying the mismatched migration history and against using `prisma migrate dev` in production.

## 17. Remaining bugs and functional gaps

- The original SQLite migration history remains incompatible with PostgreSQL; the isolated PostgreSQL baseline has not been applied to a live database.
- Tasks, milestones, people, and some review state rely on localStorage.
- Faculty project list is based on the owner-scoped project endpoint; it does not list student-owned projects.
- Student project detail reads localStorage for reviews; the API does not provide the owner's faculty review history.
- No task, notification, admin, assignment, profile edit, or password-reset APIs exist.
- The frontend can silently fall back to local state or log errors in some project/faculty flows.
- Project dates are checked for string shape but not calendar validity/order.
- Global search is visual only, and large project lists are unpaginated.
- The file UI lists metadata but has no file-download action.

## 18. Known limitations

- Database-dependent results are unknown until a PostgreSQL service and compatible migration history are available.
- The browser check covered landing and registration, not the authenticated workspace.
- The file validation helper was unit-tested, but an actual DB upload/download was not.
- No seeded development dataset, database test fixture, browser E2E suite, or frontend component suite exists.
- Some existing environment files and ignored local data are present; their values/content were not included in this report.

## 19. Recommended improvements

1. Decide and document the intended database transition. Preserve existing SQLite data and migration history; create a reviewed PostgreSQL migration path rather than rewriting applied migrations.
2. Add DB-backed tasks, notifications, team memberships, faculty assignments, and student-visible review history.
3. Add repeatable development-only seeds and isolated PostgreSQL integration tests.
4. Add frontend component and Playwright E2E coverage after persistence is available.
5. Upgrade Prisma to a non-vulnerable compatible major release only with migration and application tests.
6. Add shared rate-limit storage, production logging/monitoring, database backup/recovery, and external file storage/scanning.
7. Implement account/profile/password workflows, admin provisioning, notifications, search, pagination, and file downloads.

## Commands for review and local verification

```powershell
git status --short
git diff --check
npm test
npm run build
npm audit
```

Because this repository currently has no tracked files, inspect the staged result before committing:

```powershell
git add -A
git diff --cached --stat
git diff --cached --check
git status --short
git commit -m "Audit and harden ProjectHub" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

No push command is included.
