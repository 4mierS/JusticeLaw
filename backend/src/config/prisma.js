// Single shared Prisma client, created lazily so the API (and its tests)
// can start without a generated client or a running database.
import { PrismaClient } from "@prisma/client";

let client;
export const prisma = new Proxy({}, {
  get: (_t, prop) => (client ??= new PrismaClient())[prop],
});
