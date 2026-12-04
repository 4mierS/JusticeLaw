import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { HttpError } from "../utils/asyncHandler.js";
import { randomToken, sha256 } from "../utils/tokens.js";
import { hashPassword, verifyPassword, DUMMY_HASH } from "./passwordService.js";
import { sendMail } from "./mailService.js";
import { destroyAllSessions } from "./sessionService.js";

const HOUR = 60 * 60 * 1000;
const publicUser = ({ passwordHash, ...u }) => u;

async function issueToken(model, userId, ttlMs) {
  const token = randomToken();
  await prisma[model].create({ data: { userId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttlMs) } });
  return token;
}

export async function register({ email, password, firstName, lastName }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  // Same response either way to avoid account enumeration.
  if (existing) return;
  // Role is ALWAYS client for public registration.
  const user = await prisma.user.create({ data: { email, passwordHash: await hashPassword(password), firstName, lastName, role: "CLIENT" } });
  const token = await issueToken("verificationToken", user.id, 24 * HOUR);
  await sendMail({ to: email, subject: "Verify your JusticeLaw email", text: `Verify: ${env.CLIENT_ORIGIN}/verify-email?token=${token}` });
}

export async function login(email, password) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await verifyPassword(user?.passwordHash ?? DUMMY_HASH, password);
  if (!user || !ok || !user.isActive) throw new HttpError(401, "Invalid email or password.");
  return publicUser(user);
}

export async function verifyEmail(token) {
  const rec = await prisma.verificationToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) throw new HttpError(400, "This link is invalid or has expired.");
  await prisma.$transaction([
    prisma.verificationToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: rec.userId }, data: { emailVerifiedAt: new Date() } }),
  ]);
}

export async function requestPasswordReset(email) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) return; // silent: no enumeration
  const token = await issueToken("passwordResetToken", user.id, HOUR);
  await sendMail({ to: email, subject: "Reset your JusticeLaw password", text: `Reset: ${env.CLIENT_ORIGIN}/reset-password?token=${token}` });
}

export async function resetPassword(token, newPassword) {
  const rec = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) throw new HttpError(400, "This link is invalid or has expired.");
  await prisma.$transaction([
    prisma.passwordResetToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: rec.userId }, data: { passwordHash: await hashPassword(newPassword) } }),
  ]);
  await destroyAllSessions(rec.userId); // force re-login everywhere
}

export async function changePassword(userId, current, next) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!(await verifyPassword(user.passwordHash, current))) throw new HttpError(400, "Current password is incorrect.");
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(next) } });
  await destroyAllSessions(userId);
}

export const updateProfile = async (userId, data) => publicUser(await prisma.user.update({ where: { id: userId }, data }));

export async function deleteAccount(userId, password) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user.role === "ADMIN") throw new HttpError(403, "Administrator accounts cannot be self-deleted.");
  if (!(await verifyPassword(user.passwordHash, password))) throw new HttpError(400, "Password is incorrect.");
  // Deactivate + anonymize rather than hard delete, so case history stays consistent.
  await destroyAllSessions(userId);
  await prisma.user.update({ where: { id: userId }, data: { isActive: false, email: `deleted-${userId}@deleted.invalid`, firstName: "Deleted", lastName: "User", phone: null } });
}
