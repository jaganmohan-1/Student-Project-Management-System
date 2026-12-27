import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import authRoutes from "./routes/auth.routes.js";
import projectRoutes from "./routes/projects.routes.js";
import { startDeadlineReminderScheduler } from "./lib/deadline-reminders.js";

export const app = express();
const port = Number(process.env.PORT) || 3000;

if (!process.env.JWT_SECRET) {
  console.warn("JWT_SECRET is not configured. Authentication routes will not issue sessions.");
}

if (!process.env.DATABASE_URL) {
  console.warn("DATABASE_URL is not configured. Using the local development account store. Configure PostgreSQL for production.");
}

app.use(helmet());
app.use(cors({
  origin: [process.env.CLIENT_URL, "http://localhost:5173", "http://localhost:5174"].filter(Boolean),
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: "14mb" }));

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", service: "projecthub-api" });
});

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);

app.use((error, _request, response, _next) => {
  console.error(error);

  if (error?.type === "entity.parse.failed") {
    return response.status(400).json({ error: "Malformed JSON request." });
  }

  if (error?.type === "entity.too.large") {
    return response.status(413).json({ error: "Request body is too large." });
  }

  if (error?.code === "P1001" || error?.name === "PrismaClientInitializationError") {
    return response.status(503).json({
      error: "Database unavailable. Start PostgreSQL and configure DATABASE_URL in .env, then run the Prisma migration.",
    });
  }

  response.status(500).json({ error: "The server could not complete that request." });
});

app.use((_request, response) => {
  response.status(404).json({ error: "Route not found" });
});

const isMainModule =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  app.listen(port, () => {
    console.log(`ProjectHub API listening on http://localhost:${port}`);
    if (process.env.DATABASE_URL) {
      startDeadlineReminderScheduler();
    } else {
      console.warn("Deadline reminder scheduler is disabled because DATABASE_URL is not configured.");
    }
  });
}
