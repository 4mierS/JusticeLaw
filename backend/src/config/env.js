// Central place for environment variables. Fails fast on bad config.
import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().default("postgresql://justicelaw:justicelaw@localhost:5432/justicelaw"),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  // Used from Phase 3 (sessions). Must be long and random in production.
  SESSION_SECRET: z.string().min(16).default("dev-only-change-me-please-123456"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`));
  process.exit(1);
}
if (parsed.data.NODE_ENV === "production" && parsed.data.SESSION_SECRET.startsWith("dev-only")) {
  console.error("SESSION_SECRET must be set to a strong random value in production.");
  process.exit(1);
}
export const env = parsed.data;
