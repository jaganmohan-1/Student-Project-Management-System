import cron from "node-cron";
import { prisma } from "./prisma.js";
import { sendDeadlineReminder } from "./deadline-email.js";

const dayMilliseconds = 24 * 60 * 60 * 1000;

function dateInTimeZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function reminderDays(user) {
  try {
    const values = JSON.parse(user.deadlineReminderDays || "[1,0]");
    return Array.isArray(values) ? values : [1, 0];
  } catch {
    return [1, 0];
  }
}

export async function runDeadlineReminders(now = new Date()) {
  const timeZone = process.env.REMINDER_TIMEZONE || "UTC";
  const today = dateInTimeZone(now, timeZone);
  const projects = await prisma.project.findMany({
    where: { status: { not: "COMPLETED" } },
    include: { owner: { include: { profile: true } } },
  });

  for (const project of projects) {
    const daysUntilDeadline = Math.round((Date.parse(`${project.deadline}T00:00:00.000Z`) - Date.parse(`${today}T00:00:00.000Z`)) / dayMilliseconds);
    if (daysUntilDeadline < 0 || !reminderDays(project.owner).includes(daysUntilDeadline)) continue;

    const alreadySent = await prisma.projectReminder.findUnique({
      where: {
        projectId_userId_deadline_daysBefore: {
          projectId: project.id,
          userId: project.ownerId,
          deadline: project.deadline,
          daysBefore: daysUntilDeadline,
        },
      },
    });
    if (alreadySent) continue;

    try {
      const delivered = await sendDeadlineReminder({ user: project.owner, project, daysBefore: daysUntilDeadline });
      if (delivered) {
        await prisma.projectReminder.create({
          data: {
            projectId: project.id,
            userId: project.ownerId,
            deadline: project.deadline,
            daysBefore: daysUntilDeadline,
          },
        });
      }
    } catch (error) {
      console.error(`Could not send deadline reminder for project ${project.id}:`, error);
    }
  }
}

export function startDeadlineReminderScheduler() {
  const expression = process.env.REMINDER_CRON || "0 8 * * *";
  const timeZone = process.env.REMINDER_TIMEZONE || "UTC";
  if (!cron.validate(expression)) throw new Error("REMINDER_CRON is not a valid cron expression.");

  void runDeadlineReminders().catch((error) => console.error("Initial deadline reminder scan failed:", error));
  cron.schedule(expression, () => {
    void runDeadlineReminders().catch((error) => console.error("Deadline reminder scan failed:", error));
  }, { timezone: timeZone });
  console.log(`Deadline reminder scan scheduled with '${expression}' (${timeZone}).`);
}