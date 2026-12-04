// Server-side sessions. The cookie holds a random token; the DB stores only its hash.
import { prisma } from "../config/prisma.js";
import { randomToken, sha256 } from "../utils/tokens.js";

const DAY = 24 * 60 * 60 * 1000;
export const SESSION_TTL_MS = 7 * DAY;

export async function createSession(userId, { ip, userAgent }) {
  const token = randomToken();
  await prisma.session.create({
    data: { id: sha256(token), userId, ip, userAgent: userAgent?.slice(0, 200), expiresAt: new Date(Date.now() + SESSION_TTL_MS) },
  });
  return token;
}

export async function getSessionUser(token) {
  if (!token) return null;
  const id = sha256(token);
  const session = await prisma.session.findUnique({ where: { id }, include: { user: true } });
  if (!session || session.expiresAt < new Date() || !session.user.isActive) {
    if (session) await prisma.session.delete({ where: { id } }).catch(() => {});
    return null;
  }
  const { passwordHash, ...user } = session.user;
  return { user, sessionId: id };
}

export const destroySession = (token) => prisma.session.deleteMany({ where: { id: sha256(token) } });
export const destroyAllSessions = (userId) => prisma.session.deleteMany({ where: { userId } });
