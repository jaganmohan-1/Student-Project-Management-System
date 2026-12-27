import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { getDeadlineReminderDays, setDeadlineReminderDays } from "../lib/user-repository.js";
import { requireAuth } from "../middleware/auth.js";
import { validateProjectFileUpload } from "../lib/project-file-validation.js";

const router = Router();
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const memberSchema = z.object({
  name: z.string().max(80),
  email: z.string().max(160).optional().or(z.literal("")),
  role: z.string().max(60).optional(),
  performance: z.number().min(0).max(100).optional(),
});
const projectSchema = z.object({
  id: z.string().min(1).max(80).optional(),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(1).max(5000),
  category: z.string().max(80).optional().nullable(),
  status: z.enum(["PLANNING", "IN_PROGRESS", "ON_HOLD", "COMPLETED"]).default("PLANNING"),
  startDate: dateSchema,
  deadline: dateSchema,
  technologies: z.string().max(500).optional().nullable(),
  members: z.array(memberSchema).max(40).default([]),
});
const reminderSchema = z.object({
  daysBefore: z.array(z.number().int().min(0).max(30)).max(5)
    .refine((days) => new Set(days).size === days.length),
});
const messageSchema = z.object({
  message: z.string().trim().min(1).max(5000),
});

async function findOwnedProject(projectId, userId) {
  return prisma.project.findFirst({ where: { id: projectId, ownerId: userId } });
}

async function getAuthorName(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  return user?.profile?.displayName || user?.email || "Team member";
}

function parseProject(project) {
  return {
    ...project,
    category: project.category || "",
    technologies: project.technologies || "",
    members: JSON.parse(project.members || "[]"),
  };
}

function validationError(response, error) {
  return response.status(400).json({ error: "Please check the submitted fields.", fields: error.flatten().fieldErrors });
}

router.use(requireAuth);
router.use((_request, response, next) => {
  if (!process.env.DATABASE_URL) {
    return response.status(503).json({ error: "Project features require a configured database." });
  }
  return next();
});

router.get("/preferences", async (request, response, next) => {
  try {
    const daysBefore = await getDeadlineReminderDays(request.auth.sub);
    if (!daysBefore) return response.status(404).json({ error: "Account not found." });
    return response.json({ daysBefore });
  } catch (error) {
    return next(error);
  }
});

router.put("/preferences", async (request, response, next) => {
  const parsed = reminderSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed.error);

  try {
    const preferences = await setDeadlineReminderDays(request.auth.sub, parsed.data.daysBefore);
    return response.json({ daysBefore: JSON.parse(preferences.deadlineReminderDays) });
  } catch (error) {
    return next(error);
  }
});

router.get("/", async (request, response, next) => {
  try {
    const projects = await prisma.project.findMany({
      where: { ownerId: request.auth.sub },
      orderBy: { updatedAt: "desc" },
    });
    return response.json({ projects: projects.map(parseProject) });
  } catch (error) {
    return next(error);
  }
});

router.post("/", async (request, response, next) => {
  const parsed = projectSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed.error);

  try {
    const { members, ...data } = parsed.data;
    const project = await prisma.project.create({
      data: {
        ...data,
        category: data.category || null,
        technologies: data.technologies || null,
        members: JSON.stringify(members),
        ownerId: request.auth.sub,
      },
    });
    return response.status(201).json({ project: parseProject(project) });
  } catch (error) {
    return next(error);
  }
});

router.put("/:projectId", async (request, response, next) => {
  const parsed = projectSchema.safeParse({ ...request.body, id: request.params.projectId });
  if (!parsed.success) return validationError(response, parsed.error);

  try {
    const { id, members, ...data } = parsed.data;
    const result = await prisma.project.updateMany({
      where: { id, ownerId: request.auth.sub },
      data: {
        ...data,
        category: data.category || null,
        technologies: data.technologies || null,
        members: JSON.stringify(members),
      },
    });
    if (!result.count) return response.status(404).json({ error: "Project not found." });
    const project = await prisma.project.findFirst({ where: { id, ownerId: request.auth.sub } });
    return response.json({ project: parseProject(project) });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:projectId", async (request, response, next) => {
  try {
    const result = await prisma.project.deleteMany({ where: { id: request.params.projectId, ownerId: request.auth.sub } });
    if (!result.count) return response.status(404).json({ error: "Project not found." });
    return response.status(204).send();
  } catch (error) {
    return next(error);
  }
});

router.get("/:projectId/updates", async (request, response, next) => {
  try {
    if (!await findOwnedProject(request.params.projectId, request.auth.sub)) {
      return response.status(404).json({ error: "Project not found." });
    }
    const updates = await prisma.projectUpdate.findMany({
      where: { projectId: request.params.projectId },
      orderBy: { createdAt: "desc" },
    });
    return response.json({ updates });
  } catch (error) {
    return next(error);
  }
});

router.post("/:projectId/updates", async (request, response, next) => {
  const parsed = messageSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed.error);
  try {
    if (!await findOwnedProject(request.params.projectId, request.auth.sub)) {
      return response.status(404).json({ error: "Project not found." });
    }
    const update = await prisma.projectUpdate.create({
      data: {
        projectId: request.params.projectId,
        authorId: request.auth.sub,
        authorName: await getAuthorName(request.auth.sub),
        message: parsed.data.message,
      },
    });
    return response.status(201).json({ update });
  } catch (error) {
    return next(error);
  }
});

router.get("/:projectId/comments", async (request, response, next) => {
  try {
    if (!await findOwnedProject(request.params.projectId, request.auth.sub)) {
      return response.status(404).json({ error: "Project not found." });
    }
    const comments = await prisma.projectComment.findMany({
      where: { projectId: request.params.projectId },
      orderBy: { createdAt: "desc" },
    });
    return response.json({ comments });
  } catch (error) {
    return next(error);
  }
});

router.post("/:projectId/comments", async (request, response, next) => {
  const parsed = messageSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed.error);
  try {
    if (!await findOwnedProject(request.params.projectId, request.auth.sub)) {
      return response.status(404).json({ error: "Project not found." });
    }
    const comment = await prisma.projectComment.create({
      data: {
        projectId: request.params.projectId,
        authorId: request.auth.sub,
        authorName: await getAuthorName(request.auth.sub),
        message: parsed.data.message,
      },
    });
    return response.status(201).json({ comment });
  } catch (error) {
    return next(error);
  }
});

router.get("/:projectId/files", async (request, response, next) => {
  try {
    if (!await findOwnedProject(request.params.projectId, request.auth.sub)) {
      return response.status(404).json({ error: "Project not found." });
    }
    const files = await prisma.projectFile.findMany({
      where: { projectId: request.params.projectId },
      orderBy: { uploadedAt: "desc" },
      select: {
        id: true,
        projectId: true,
        uploadedById: true,
        fileName: true,
        contentType: true,
        size: true,
        uploadedAt: true,
      },
    });
    return response.json({ files });
  } catch (error) {
    return next(error);
  }
});

router.post("/:projectId/files", async (request, response, next) => {
  const validation = validateProjectFileUpload(request.body || {});
  if (!validation.ok) return response.status(400).json({ error: validation.error });
  try {
    if (!await findOwnedProject(request.params.projectId, request.auth.sub)) {
      return response.status(404).json({ error: "Project not found." });
    }
    const file = await prisma.projectFile.create({
      data: {
        projectId: request.params.projectId,
        uploadedById: request.auth.sub,
        fileName: request.body.fileName,
        contentType: request.body.contentType,
        size: request.body.size,
        data: validation.buffer,
      },
      select: {
        id: true,
        projectId: true,
        uploadedById: true,
        fileName: true,
        contentType: true,
        size: true,
        uploadedAt: true,
      },
    });
    return response.status(201).json({ file });
  } catch (error) {
    return next(error);
  }
});

export default router;