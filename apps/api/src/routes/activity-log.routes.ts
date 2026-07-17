import { Router } from "express";
import { activityLogController } from "../controllers/activity-log.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";

const router = Router({ mergeParams: true });

router.get("/", requireBusinessRole(["OWNER", "MANAGER"]), activityLogController.list);

export default router;
