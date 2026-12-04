// Secure CLI admin setup: npm run create-admin
// Password is typed interactively (hidden), never stored in files or shell history.
import readline from "node:readline";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/services/passwordService.js";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q, hidden = false) => new Promise((resolve) => {
  if (hidden) rl._writeToOutput = (s) => { if (s.includes(q)) process.stdout.write(s); };
  rl.question(q, (a) => { if (hidden) process.stdout.write("\n"); resolve(a.trim()); });
});

const email = (await ask("Admin email: ")).toLowerCase();
const firstName = await ask("First name: ");
const lastName = await ask("Last name: ");
const password = await ask("Password (min 12 chars): ", true);
rl.close();
if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 12 || !firstName || !lastName) {
  console.error("Invalid input. Password must be at least 12 characters."); process.exit(1);
}
const prisma = new PrismaClient();
await prisma.user.create({ data: { email, firstName, lastName, role: "ADMIN", passwordHash: await hashPassword(password), emailVerifiedAt: new Date() } });
console.log("Admin created:", email);
await prisma.$disconnect();
