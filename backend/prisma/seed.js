// Development seed: synthetic public content only.
// Demo users/lawyers/cases are added in Phase 3+ (they need password hashing).
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const areas = [
  ["criminal-law", "Criminal Law", "Defense built on precision and discretion.", "scale"],
  ["family-law", "Family Law", "Compassionate guidance through life's hardest moments.", "users"],
  ["corporate-law", "Corporate Law", "Strategic counsel for companies at every stage.", "briefcase"],
  ["civil-law", "Civil Law", "Resolving disputes with clarity and resolve.", "gavel"],
  ["real-estate-law", "Real Estate Law", "Secure transactions and protected property rights.", "building"],
  ["employment-law", "Employment Law", "Fair outcomes for employers and employees.", "handshake"],
];

async function main() {
  for (const [i, [slug, name, summary, icon]] of areas.entries()) {
    await prisma.practiceArea.upsert({
      where: { slug },
      update: { name, summary, icon, sortOrder: i },
      create: { slug, name, summary, icon, sortOrder: i,
        description: `${summary} (Demo content: replace with your firm's real description.)` },
    });
  }
  await prisma.testimonial.deleteMany();
  await prisma.testimonial.createMany({ data: [
    { authorName: "Demo Client A", authorRole: "Business Owner", quote: "Clear communication and a result we could rely on.", isPublished: true },
    { authorName: "Demo Client B", authorRole: "Homeowner", quote: "They handled every detail with care. (Fictional testimonial.)", isPublished: true },
  ]});
  await prisma.article.upsert({
    where: { slug: "what-to-expect-first-consultation" },
    update: {},
    create: { slug: "what-to-expect-first-consultation", title: "What to Expect From Your First Consultation",
      excerpt: "A short guide to preparing for your first meeting with a lawyer.",
      body: "Demo article body. Replace with real content.", category: "Guides",
      isPublished: true, publishedAt: new Date() },
  });
  console.log("Seed complete.");
}
main().finally(() => prisma.$disconnect());
