// Random tokens, hashing and CSRF derivation. Raw tokens are never stored in the DB.
import crypto from "node:crypto";
import { env } from "../config/env.js";

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("hex");
export const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");
// CSRF token is bound to the session: HMAC(secret, sessionId).
export const csrfFor = (sessionId) => crypto.createHmac("sha256", env.SESSION_SECRET).update(sessionId).digest("hex");
export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
