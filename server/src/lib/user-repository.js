import { prisma } from "./prisma.js";
import { createDevUser, findDevUserByEmail, findDevUserById } from "./dev-user-store.js";

const usePostgres = Boolean(process.env.DATABASE_URL);

export function isUsingPostgres() {
  return usePostgres;
}

export async function findUserByEmail(email) {
  if (!usePostgres) return findDevUserByEmail(email);
  return prisma.user.findUnique({ where: { email }, include: { profile: true } });
}

export async function findUserById(id) {
  if (!usePostgres) return findDevUserById(id);
  return prisma.user.findUnique({ where: { id }, include: { profile: true } });
}

export async function createUser(data) {
  if (!usePostgres) return createDevUser(data);
  return prisma.user.create({
    data: {
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role,
      profile: { create: { displayName: data.displayName } },
    },
    include: { profile: true },
  });
}

export async function getDeadlineReminderDays(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { deadlineReminderDays: true } });
  if (!user) return null;

  try {
    const days = JSON.parse(user.deadlineReminderDays);
    return Array.isArray(days) ? days : [1, 0];
  } catch {
    return [1, 0];
  }
}

export async function setDeadlineReminderDays(userId, days) {
  return prisma.user.update({
    where: { id: userId },
    data: { deadlineReminderDays: JSON.stringify(days) },
    select: { deadlineReminderDays: true },
  });
}
