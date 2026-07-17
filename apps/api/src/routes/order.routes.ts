import { Router } from "express";
import { orderController } from "../controllers/order.controller";
import { invoiceController } from "../controllers/invoice.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createOrderSchema, updateOrderStatusSchema } from "../validators/order.validator";

const router = Router({ mergeParams: true });

router.post("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), validate(createOrderSchema), orderController.create);
router.get("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), orderController.list);
router.get("/:orderId", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), orderController.getOne);
router.patch(
  "/:orderId/status",
  requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]),
  validate(updateOrderStatusSchema),
  orderController.updateStatus
);
router.post("/:orderId/cancel", requireBusinessRole(["OWNER", "MANAGER"]), orderController.cancel);
router.post("/:orderId/invoice", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), invoiceController.generateForOrder);

export default router;
