// Security middleware bundle: headers, CORS, rate limiting.
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

export const securityHeaders = helmet({
  // The API serves JSON only, so a strict CSP is safe here.
  contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
});

export const corsPolicy = cors({ origin: env.CLIENT_ORIGIN, credentials: true });

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
