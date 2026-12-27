import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { after, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = "";
process.env.JWT_SECRET = "test-only-secret-with-more-than-32-characters";
process.env.NODE_ENV = "test";

const tempDir = await mkdtemp(join(tmpdir(), "projecthub-auth-"));
process.env.DEV_USERS_PATH = join(tempDir, "users.json");

const { app } = await import("../src/server.js");
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

async function postJson(path, body) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("registration ignores client-supplied roles and never returns password hashes", async () => {
  const response = await postJson("/api/auth/register", {
    fullName: "Example Student",
    email: "student@example.test",
    password: "a-strong-test-password",
    role: "FACULTY",
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.user.role, "STUDENT");
  assert.equal(body.user.profile.displayName, "Example Student");
  assert.equal("passwordHash" in body.user, false);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(response.headers.get("set-cookie"), /SameSite=Lax/i);
});

test("registration does not create an account when JWT sessions are not configured", async () => {
  const secret = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;

  try {
    const response = await postJson("/api/auth/register", {
      fullName: "Unconfigured Student",
      email: "unconfigured@example.test",
      password: "a-strong-test-password",
    });
    assert.equal(response.status, 503);
  } finally {
    process.env.JWT_SECRET = secret;
  }

  const login = await postJson("/api/auth/login", {
    email: "unconfigured@example.test",
    password: "a-strong-test-password",
  });
  assert.equal(login.status, 401);
});

test("registration validates input and rejects duplicate email addresses", async () => {
  const invalidResponse = await postJson("/api/auth/register", {
    fullName: "",
    email: "' OR 1=1 --",
    password: "weak",
  });
  assert.equal(invalidResponse.status, 400);
  const invalidBody = await invalidResponse.json();
  assert.equal(invalidBody.error, "Please check the submitted fields.");
  assert.deepEqual(Object.keys(invalidBody.fields).sort(), ["email", "fullName", "password"]);

  const duplicateResponse = await postJson("/api/auth/register", {
    fullName: "Another Student",
    email: "STUDENT@example.test",
    password: "a-strong-test-password",
  });
  assert.equal(duplicateResponse.status, 409);
});

test("login, protected profile, and logout use the HTTP-only session cookie", async () => {
  const invalidLogin = await postJson("/api/auth/login", {
    email: "student@example.test",
    password: "incorrect-password",
  });
  assert.equal(invalidLogin.status, 401);

  const login = await postJson("/api/auth/login", {
    email: "student@example.test",
    password: "a-strong-test-password",
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const profile = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie },
  });
  assert.equal(profile.status, 200);
  assert.equal((await profile.json()).user.email, "student@example.test");

  const logout = await postJson("/api/auth/logout", {});
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get("set-cookie"), /Expires=Thu, 01 Jan 1970/i);
});

test("protected profile rejects missing and invalid cookies", async () => {
  const missing = await fetch(`${baseUrl}/api/auth/me`);
  const invalid = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: "projecthub_token=invalid" },
  });
  const expiredToken = jwt.sign({ role: "STUDENT" }, process.env.JWT_SECRET, {
    subject: "expired_test_user",
    expiresIn: -1,
  });
  const signedToken = jwt.sign({ role: "STUDENT" }, process.env.JWT_SECRET, {
    subject: "tampered_test_user",
    expiresIn: "1h",
  });
  const [header, payload, signature] = signedToken.split(".");
  const tamperedToken = `${header}.${payload}.${signature.startsWith("a") ? "b" : "a"}${signature.slice(1)}`;
  const expired = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: `projecthub_token=${expiredToken}` },
  });
  const tampered = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: `projecthub_token=${tamperedToken}` },
  });

  assert.equal(missing.status, 401);
  assert.equal(invalid.status, 401);
  assert.equal(expired.status, 401);
  assert.equal(tampered.status, 401);
});

test("malformed JSON and untrusted deployment origins are rejected safely", async () => {
  const malformed = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(malformed.status, 400);

  const preflight = await fetch(`${baseUrl}/api/auth/login`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://attacker.vercel.app",
      "Access-Control-Request-Method": "POST",
    },
  });
  assert.equal(preflight.headers.has("access-control-allow-origin"), false);

  const allowedOrigin = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "http://localhost:5173" },
  });
  assert.equal(allowedOrigin.headers.get("access-control-allow-origin"), "http://localhost:5173");
});

test("health endpoint reports liveness and protected project features require a database", async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok", service: "projecthub-api" });

  const login = await postJson("/api/auth/login", {
    email: "student@example.test",
    password: "a-strong-test-password",
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const projects = await fetch(`${baseUrl}/api/projects`, {
    headers: { Cookie: cookie },
  });
  assert.equal(projects.status, 503);
  assert.equal((await projects.json()).error, "Project features require a configured database.");
});

test("repeated login attempts are rate limited", async () => {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await postJson("/api/auth/login", {
      email: "missing@example.test",
      password: "incorrect-password",
    });
    assert.equal(response.status, 401);
  }

  const limited = await postJson("/api/auth/login", {
    email: "missing@example.test",
    password: "incorrect-password",
  });
  assert.equal(limited.status, 429);
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
  await rm(tempDir, { recursive: true, force: true });
});
