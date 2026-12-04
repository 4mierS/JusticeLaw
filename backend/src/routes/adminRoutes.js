import { Router } from "express";
import * as c from "../controllers/adminController.js";
import { validate } from "../validators/authValidators.js";
import { activeSchema, contactStatusSchema } from "../validators/caseValidators.js";

const router = Router(); // mounted behind requireRole("ADMIN")
router.get("/stats", c.stats);
router.get("/users", c.users);
router.patch("/users/:id/active", validate(activeSchema), c.setUserActive);
router.get("/contact-requests", c.contacts);
router.patch("/contact-requests/:id", validate(contactStatusSchema), c.setContactStatus);
router.get("/audit-logs", c.auditLogs);
export default router;
