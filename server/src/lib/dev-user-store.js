import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dataPath = resolve(process.env.DEV_USERS_PATH || resolve(dirname(fileURLToPath(import.meta.url)), "../../data/dev-users.json"));

async function readUsers() {
  try {
    return JSON.parse(await readFile(dataPath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return [];
  }
}

async function writeUsers(users) {
  await mkdir(dirname(dataPath), { recursive: true });
  await writeFile(dataPath, JSON.stringify(users, null, 2), "utf8");
}

export async function findDevUserByEmail(email) {
  const users = await readUsers();
  return users.find((user) => user.email === email) || null;
}

export async function findDevUserById(id) {
  const users = await readUsers();
  return users.find((user) => user.id === id) || null;
}

export async function createDevUser({ email, passwordHash, role, displayName }) {
  const users = await readUsers();
  const user = {
    id: `dev_${crypto.randomUUID()}`,
    email,
    passwordHash,
    role,
    profile: {
      id: `dev_profile_${crypto.randomUUID()}`,
      userId: "",
      displayName,
      avatarUrl: null,
      bio: null,
    },
  };
  user.profile.userId = user.id;
  users.push(user);
  await writeUsers(users);
  return user;
}
