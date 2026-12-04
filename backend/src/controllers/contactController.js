import { contactSchema } from "../validators/contactValidator.js";
import { createContactRequest } from "../services/contactService.js";

export async function submitContact(req, res, next) {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Please check the form fields.",
        fields: Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message])),
      });
    }
    // Bots that fill the honeypot get a fake success and nothing is stored.
    if (parsed.data.website) return res.status(201).json({ ok: true });
    await createContactRequest(parsed.data);
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
}
