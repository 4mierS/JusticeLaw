// Synthetic demo users/cases. Requires DEMO_PASSWORD (12+ chars) in the environment:
//   DEMO_PASSWORD='choose-a-long-password' npm run seed:demo
// Run `npm run seed` first (practice areas). Never use this on a real deployment.
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/services/passwordService.js";

const pw = process.env.DEMO_PASSWORD;
if (!pw || pw.length < 12) { console.error("Set DEMO_PASSWORD (12+ chars)."); process.exit(1); }
const prisma = new PrismaClient();
const passwordHash = await hashPassword(pw);
const base = { passwordHash, emailVerifiedAt: new Date() };
const area = (slug) => prisma.practiceArea.findUniqueOrThrow({ where: { slug } });

const mkLawyer = async (email, firstName, lastName, slug, title, bio, years, areas) =>
  prisma.lawyerProfile.upsert({
    where: { slug }, update: {},
    create: { slug, title, bio, yearsExperience: years,
      user: { create: { ...base, email, firstName, lastName, role: "LAWYER" } },
      practiceAreas: { connect: await Promise.all(areas.map(async (s) => ({ id: (await area(s)).id }))) } },
  });

const l1 = await mkLawyer("lawyer1@example.com", "Layla", "Haddad", "layla-haddad", "Senior Partner", "Fictional demo profile. Focus on corporate and civil matters.", 18, ["corporate-law", "civil-law"]);
const l2 = await mkLawyer("lawyer2@example.com", "Omar", "Nasser", "omar-nasser", "Partner", "Fictional demo profile. Focus on family and criminal defense.", 12, ["family-law", "criminal-law"]);
const client = await prisma.user.upsert({ where: { email: "client1@example.com" }, update: {}, create: { ...base, email: "client1@example.com", firstName: "Sam", lastName: "Carter", role: "CLIENT" } });
await prisma.user.upsert({ where: { email: "client2@example.com" }, update: {}, create: { ...base, email: "client2@example.com", firstName: "Dana", lastName: "Reed", role: "CLIENT" } });
const client2 = await prisma.user.findUniqueOrThrow({ where: { email: "client2@example.com" } });

async function mkCase(reference, title, summary, status, clientId, lawyer, slug) {
  const c = await prisma.case.upsert({ where: { reference }, update: {}, create: { reference, title, summary, status, clientId, lawyerId: lawyer.id, practiceAreaId: (await area(slug)).id } });
  if (!(await prisma.caseUpdate.count({ where: { caseId: c.id } }))) {
    await prisma.caseUpdate.createMany({ data: [
      { caseId: c.id, authorId: lawyer.userId, message: "Case opened and initial documents reviewed.", visibleToClient: true },
      { caseId: c.id, authorId: lawyer.userId, message: "Internal strategy discussion held.", visibleToClient: false },
    ]});
    await prisma.caseNote.create({ data: { caseId: c.id, authorId: lawyer.userId, body: "Internal note: confidential strategy (demo)." } });
  }
}
await mkCase("JL-2026-0001", "Commercial lease dispute (demo)", "Fictional dispute over a commercial lease.", "ACTIVE", client.id, l1, "civil-law");
await mkCase("JL-2026-0002", "Custody agreement review (demo)", "Fictional family matter.", "EVALUATION", client2.id, l2, "family-law");
console.log("Demo data ready: client1@example.com, client2@example.com, lawyer1@example.com, lawyer2@example.com (password = DEMO_PASSWORD)");
await prisma.$disconnect();
