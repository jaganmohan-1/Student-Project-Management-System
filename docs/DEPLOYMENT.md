# Public deployment setup

This project has three separate runtime parts:

- Frontend React app: Vite app in `client/`
- Backend API: Express app in `server/src/`
- Database: Prisma schema configured for PostgreSQL

## Recommended production stack

- Frontend: Vercel
- Backend: Render or Railway
- Database: Supabase or Neon
- File storage: Supabase Storage or Cloudinary

## 1. Prepare the backend

Create a production environment file for the server.

Example values:

```env
PORT=3000
CLIENT_URL=https://your-frontend-domain.com
APP_URL=https://your-frontend-domain.com
JWT_SECRET=replace-with-a-long-random-secret
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
MAIL_FROM=no-reply@yourdomain.com
REMINDER_CRON=0 8 * * *
REMINDER_TIMEZONE=UTC
```

Important:
- do not use the local SQLite database in production
- run Prisma migrations against the production database

The original migration lock and SQL under `server/prisma/` target SQLite. A separate PostgreSQL schema and initial migration are under `server/prisma/postgresql/`, and the `db:deploy` script uses that path. This initial migration is for a new, empty PostgreSQL database only. Do not run it against an existing database until its schema and migration history have been reviewed and safely baselined. Do not use `prisma migrate dev` against production. The PostgreSQL migration has not yet been applied to a live database in this environment.

For a reviewed, empty production database, deploy migrations with:

```bash
npm run db:deploy --workspace server
```

## 2. Deploy the backend

Deploy the `server` app as a web service on Render or Railway.

After deployment, copy the public URL, for example:

```text
https://projecthub-api.onrender.com
```

## 3. Deploy the frontend

Deploy the `client` app to Vercel.

Set this environment variable in the Vercel project:

```env
VITE_API_URL=https://projecthub-api.onrender.com/api
```

Then update the frontend domain in the backend configuration:

```env
CLIENT_URL=https://your-frontend-domain.com
APP_URL=https://your-frontend-domain.com
```

## 4. Configure CORS

The backend allows requests from the configured frontend domain and the explicit localhost development origins only. Add each production or preview origin explicitly with `CLIENT_URL`; wildcard hosting-provider subdomains are not trusted.

The CORS configuration is in the server entry point and should include:

- your deployed frontend URL
- localhost for dev testing

Example:

```js
origin: [process.env.CLIENT_URL, "http://localhost:5173", "http://localhost:5174"].filter(Boolean)
```

## 5. Upload storage for public use

For project file uploads, the easiest public deployment setup is:

- use Supabase Storage for uploaded files
- keep only metadata in the database
- store the file URL in the app

This is better than saving large files directly in the database for a public app.

## 6. Test after deployment

Verify these flows work from the live app:

- user registration/login
- project creation
- project updates
- project comments
- file upload
- faculty review submission
- API requests from frontend to backend

## 7. Optional custom domain

After the frontend and backend are live, add a custom domain such as:

```text
https://projecthub.yourdomain.com
```

This gives the site a proper public-facing production URL.
