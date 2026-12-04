import { z } from "zod";
export const updateSchema = z.object({ message: z.string().trim().min(1).max(2000), visibleToClient: z.boolean().default(true) });
export const noteSchema = z.object({ body: z.string().trim().min(1).max(4000) });
export const statusSchema = z.object({ status: z.enum(["INTAKE", "EVALUATION", "ACTIVE", "ON_HOLD", "CLOSED"]) });
export const contactStatusSchema = z.object({ status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED"]) });
export const activeSchema = z.object({ isActive: z.boolean() });
