import { Router } from "express";
import { inventoryController } from "../controllers/inventory.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { validate } from "../middlewares/validate.middleware";
import { inventoryAdjustSchema } from "../validators/product.validator";

const router = Router({ mergeParams: true });

router.get("/logs", requireBusinessRole(["OWNER", "MANAGER"]), inventoryController.listLogs);
router.get("/low-stock", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), inventoryController.lowStock);
router.post("/adjust", requireBusinessRole(["OWNER", "MANAGER"]), validate(inventoryAdjustSchema), inventoryController.adjust);

export default router;
