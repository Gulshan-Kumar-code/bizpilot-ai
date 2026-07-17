import { Router } from "express";
import rateLimit from "express-rate-limit";
import { aiController } from "../controllers/ai.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";

const router = Router({ mergeParams: true });

// LLM calls cost real money per request — a tighter limit than most routes.
const chatLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

router.post("/chat", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), chatLimiter, aiController.chat);
router.post("/confirm", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), chatLimiter, aiController.confirm);

export default router;
