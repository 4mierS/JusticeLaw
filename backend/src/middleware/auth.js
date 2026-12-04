// Authentication, role checks, Origin check and CSRF protection.
import { env } from "../config/env.js";
import { getSessionUser } from "../services/sessionService.js";
import { csrfFor, safeEqual } from "../utils/tokens.js";

export const COOKIE = "jl_sid";
export const cookieOptions = (maxAge) => ({
  httpOnly: true, sameSite: "lax", secure: env.NODE_ENV === "production", path: "/", maxAge,
});

// Loads the user from the session cookie (if any) onto req.
export async function attachUser(req, _res, next) {
  try {
    const found = await getSessionUser(req.cookies?.[COOKIE]);
    if (found) { req.user = found.user; req.sessionId = found.sessionId; }
    next();
  } catch (e) { next(e); }
}

// Blocks cross-site state-changing requests: Origin must match our frontend.
export function originCheck(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (origin && origin !== env.CLIENT_ORIGIN) return res.status(403).json({ error: "Forbidden origin." });
  next();
}

// Logged-in users must send X-CSRF-Token (from GET /auth/me) on mutations.
export function csrfProtect(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || !req.user) return next();
  if (!safeEqual(req.get("x-csrf-token") ?? "", csrfFor(req.sessionId))) return res.status(403).json({ error: "Invalid CSRF token." });
  next();
}

export const requireAuth = (req, res, next) => (req.user ? next() : res.status(401).json({ error: "Authentication required." }));
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "Authentication required." });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: "You do not have access to this resource." });
  next();
};
