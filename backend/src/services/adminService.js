import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/asyncHandler.js";
import { audit } from "./auditService.js";

export async function stats() {
  const [clients, lawyers, activeCases, newContacts] = await Promise.all([
    prisma.user.count({ where: { role: "CLIENT", isActive: true } }),
    prisma.user.count({ where: { role: "LAWYER", isActive: true } }),
    prisma.case.count({ where: { status: { in: ["INTAKE", "EVALUATION", "ACTIVE"] } } }),
    prisma.contactRequest.count({ where: { status: "NEW" } }),
  ]);
  return { clients, lawyers, activeCases, newContacts };
}

export const listUsers = () =>
  prisma.user.findMany({ select: { id: true, email: true, role: true, firstName: true, lastName: true, isActive: true, emailVerifiedAt: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 200 });

export async function setUserActive(adminId, id, isActive, ip) {
  if (id === adminId) throw new HttpError(400, "You cannot deactivate your own account.");
  const u = await prisma.user.update({ where: { id }, data: { isActive }, select: { id: true, isActive: true } }).catch(() => null);
  if (!u) throw new HttpError(404, "User not found.");
  if (!isActive) await prisma.session.deleteMany({ where: { userId: id } });
  await audit(adminId, isActive ? "user.activated" : "user.deactivated", "User", id, null, ip);
  return u;
}

export const listContactRequests = () => prisma.contactRequest.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
export async function setContactStatus(adminId, id, status, ip) {
  const r = await prisma.contactRequest.update({ where: { id }, data: { status } }).catch(() => null);
  if (!r) throw new HttpError(404, "Request not found.");
  await audit(adminId, "contact.status_changed", "ContactRequest", id, { status }, ip);
  return r;
}
export const listAuditLogs = () => prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { actor: { select: { email: true } } } });
