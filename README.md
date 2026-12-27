# ProjectHub

ProjectHub is a full-stack student project management system for students, faculty, and administrators. This repository is being built progressively so each layer remains understandable and runnable.

## Step 1: Development setup

### Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Git
- PostgreSQL 15 or newer (needed in the database step)

Verify the tools from PowerShell:

```powershell
node --version
npm --version
git --version
```

### Repository structure

```text
client/       React and Vite frontend
server/       Express API and server-side code
docs/         Project documentation
backend/      Existing starter API kept for reference during migration
front end/    Existing starter page kept for reference during migration
```

### Environment file

Copy `.env.example` to `server/.env` and replace the placeholder values before starting the backend. The real `.env` file is ignored by Git.

### PostgreSQL setup

Start the local PostgreSQL service (Docker is optional), then configure the server environment:

```powershell
Copy-Item .env.example server/.env
docker compose up -d postgres
npm run db:deploy --workspace server
```

The PostgreSQL schema and baseline migration are under `server/prisma/postgresql/`. The baseline is intended for a new, empty PostgreSQL database; review and baseline existing databases before deploying it.

When `DATABASE_URL` is not present, local development uses an ignored file-backed account store at `server/data/dev-users.json` for authentication. Project features and deadline reminders require the configured Prisma PostgreSQL database.

### Deadline email reminders

The project owner can enable reminders one day before a deadline and/or on the due date in **Workspace settings**. The backend scans at `REMINDER_CRON` (default `08:00` daily in `REMINDER_TIMEZONE`, default `UTC`) and records successful deliveries to avoid sending duplicates. During local development, the server logs a reminder preview if SMTP is not configured. To send real email, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` in `server/.env`. Set `APP_URL` to the reachable frontend URL used in email links.

For reminders to run while your computer/browser is off, deploy the backend and database to an always-on host. Use a single scheduler instance unless the scheduler is moved to a dedicated worker.

### Current status

The client, authentication API, owner-scoped project persistence, and configurable project deadline email reminders are available. Run the migration after pulling schema changes and configure SMTP before expecting real emails.

## License

This project is licensed under the MIT License.