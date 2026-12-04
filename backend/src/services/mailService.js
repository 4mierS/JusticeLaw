// DEMO MAILER: prints emails to the server log. No real email is sent.
// To send real email, replace sendMail with an SMTP/provider call (see DEPLOYMENT notes).
import { env } from "../config/env.js";

export async function sendMail({ to, subject, text }) {
  if (env.NODE_ENV !== "test") console.log(`\n[DEMO EMAIL] to=${to}\nsubject=${subject}\n${text}\n`);
}
