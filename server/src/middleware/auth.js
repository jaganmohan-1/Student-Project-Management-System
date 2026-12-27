import jwt from "jsonwebtoken";

const cookieName = "projecthub_token";

export function createAuthCookie(response, user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const token = jwt.sign({ role: user.role }, secret, {
    subject: user.id,
    expiresIn: "7d",
  });

  response.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(response) {
  response.clearCookie(cookieName, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export function requireAuth(request, response, next) {
  const token = request.cookies?.[cookieName];
  const secret = process.env.JWT_SECRET;

  if (!token || !secret) {
    return response.status(401).json({ error: "Authentication required" });
  }

  try {
    request.auth = jwt.verify(token, secret);
    return next();
  } catch {
    return response.status(401).json({ error: "Authentication required" });
  }
}
