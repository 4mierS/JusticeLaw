// Case access rules live here (object-level authorization) so every route reuses them.
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/asyncHandler.js";
import { audit } from "./auditService.js";

// Pure function: can this user see/modify this case at all?
export function canAccessCase(user, c) {
  if (!user || !c) return false;
  if (user.role === "ADMIN") return true;
  if (user.role === "CLIENT") return c.clientId === user.id;
  if (user.role === "LAWYER") return c.lawyer?.userId === user.id;
  return false;
}
export const canWriteCase = (user, c) => user.role !== "CLIENT" && canAccessCase(user, c);

const summarySelect = {
  id: true, reference: true, title: true, status: true, createdAt: true, updatedAt: true,
  practiceArea: { select: { name: true } },
  client: { select: { firstName: true, lastName: true } },
  lawyer: { select: { title: true, user: { select: { firstName: true, lastName: true } } } },
};

export function listCasesFor(user) {
  const where = user.role === "CLIENT" ? { clientId: user.id } : user.role === "LAWYER" ? { lawyer: { userId: user.id } } : {};
  return prisma.case.findMany({ where, select: summarySelect, orderBy: { updatedAt: "desc" } });
}

async function loadCase(id) {
  return prisma.case.findUnique({ where: { id }, include: { lawyer: { include: { user: true } } } });
}

export async function getCaseFor(user, id) {
  const base = await loadCase(id);
  // 404 (not 403) so users cannot probe which case IDs exist.
  if (!canAccessCase(user, base)) throw new HttpError(404, "Case not found.");
  const isStaff = user.role !== "CLIENT";
  const full = await prisma.case.findUnique({
    where: { id },
    select: {
      ...summarySelect, summary: true,
      updates: { where: isStaff ? {} : { visibleToClient: true }, orderBy: { createdAt: "desc" }, select: { id: true, message: true, visibleToClient: true, createdAt: true, author: { select: { firstName: true, lastName: true } } } },
      // Internal notes are never selected for clients.
      ...(isStaff ? { notes: { orderBy: { createdAt: "desc" }, select: { id: true, body: true, createdAt: true, author: { select: { firstName: true, lastName: true } } } } } : {}),
    },
  });
  return full;
}

async function requireWritable(user, id) {
  const base = await loadCase(id);
  if (!canWriteCase(user, base)) throw new HttpError(404, "Case not found.");
  return base;
}

export async function addUpdate(user, caseId, { message, visibleToClient }, ip) {
  await requireWritable(user, caseId);
  const u = await prisma.caseUpdate.create({ data: { caseId, authorId: user.id, message, visibleToClient } });
  await audit(user.id, "case.update_added", "Case", caseId, { updateId: u.id }, ip);
  return u;
}
export async function addNote(user, caseId, body, ip) {
  await requireWritable(user, caseId);
  const n = await prisma.caseNote.create({ data: { caseId, authorId: user.id, body } });
  await audit(user.id, "case.note_added", "Case", caseId, { noteId: n.id }, ip);
  return n;
}
export async function setStatus(user, caseId, status, ip) {
  await requireWritable(user, caseId);
  const c = await prisma.case.update({ where: { id: caseId }, data: { status } });
  await audit(user.id, "case.status_changed", "Case", caseId, { status }, ip);
  return c;
}
