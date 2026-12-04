import { z } from "zod";

const email = z.string().trim().toLowerCase().email().max(200);
// 12+ chars, long enough to resist guessing; max prevents hashing DoS.
const password = z.string().min(12, "Use at least 12 characters.").max(128);
const name = z.string().trim().min(1).max(60);

export const registerSchema = z.object({ email, password, firstName: name, lastName: name });
export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export const tokenSchema = z.object({ token: z.string().length(64) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().length(64), password });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password });
export const profileSchema = z.object({ firstName: name, lastName: name, phone: z.string().trim().max(30).nullable().optional() });
export const deleteSchema = z.object({ password: z.string().min(1).max(128) });

// Express middleware factory: validates req.body, replaces it with parsed data.
export const validate = (schema) => (req, res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) {
    return res.status(400).json({ error: "Please check the form fields.", fields: Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message])) });
  }
  req.body = r.data;
  next();
};
