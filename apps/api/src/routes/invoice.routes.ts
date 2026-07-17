import { Router } from "express";
import { invoiceController } from "../controllers/invoice.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";

const router = Router({ mergeParams: true });

router.get("/:invoiceId/download", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), invoiceController.download);

export default router;
