import { Router } from "express";
import { analyticsController } from "../controllers/analytics.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";

const router = Router({ mergeParams: true });

router.get("/", requireBusinessRole(["OWNER", "MANAGER"]), analyticsController.getDashboard);

export default router;
