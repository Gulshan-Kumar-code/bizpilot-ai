import { Router } from "express";
import { notificationController } from "../controllers/notification.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";

const router = Router({ mergeParams: true });

router.get("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), notificationController.list);
router.patch("/read-all", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), notificationController.markAllRead);
router.patch("/:notificationId/read", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), notificationController.markRead);

export default router;
