import bcrypt from "bcrypt";
import { rateLimit } from "express-rate-limit";
import { Router } from "express";
import { z } from "zod";
import { clearAuthCookie, createAuthCookie, requireAuth } from "../middleware/auth.js";
import { createUser, findUserByEmail, findUserById } from "../lib/user-repository.js";

const router = Router();
const passwordRounds = 12;
const authLimitOptions = {
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Please try again later." },
};
const registerLimiter = rateLimit(authLimitOptions);
const loginLimiter = rateLimit(authLimitOptions);
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(8).max(72),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(1).max(72),
});

function publicUser(user) {
  return { id: user.id, email: user.email, role: user.role, profile: user.profile };
}

function validationError(response, error) {
  return response.status(400).json({ error: "Please check the submitted fields.", fields: error.flatten().fieldErrors });
}

function requireJwtConfiguration(_request, response, next) {
  if (!process.env.JWT_SECRET) {
    return response.status(503).json({ error: "Authentication is not configured. Set JWT_SECRET before creating a session." });
  }
  return next();
}

router.post("/register", registerLimiter, requireJwtConfiguration, async (request, response, next) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed.error);

  try {
    const { fullName, email, password } = parsed.data;
    const existingUser = await findUserByEmail(email);
    if (existingUser) return response.status(409).json({ error: "An account with this email already exists." });

    const passwordHash = await bcrypt.hash(password, passwordRounds);
    const user = await createUser({ email, passwordHash, role: "STUDENT", displayName: fullName });

    createAuthCookie(response, user);
    return response.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error?.code === "P2002") {
      return response.status(409).json({ error: "An account with this email already exists." });
    }
    return next(error);
  }
});

router.post("/login", loginLimiter, requireJwtConfiguration, async (request, response, next) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) return validationError(response, parsed.error);

  try {
    const { email, password } = parsed.data;
    const user = await findUserByEmail(email);
    const passwordMatches = user && await bcrypt.compare(password, user.passwordHash);
    if (!user || !passwordMatches) return response.status(401).json({ error: "Email or password is incorrect." });

    createAuthCookie(response, user);
    return response.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", (_request, response) => {
  clearAuthCookie(response);
  return response.status(204).send();
});

router.get("/me", requireAuth, async (request, response, next) => {
  try {
    const user = await findUserById(request.auth.sub);
    if (!user) return response.status(401).json({ error: "Authentication required" });
    return response.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

export default router;
