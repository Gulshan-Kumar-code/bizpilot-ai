import { Router } from "express";
import { customerController } from "../controllers/customer.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createCustomerSchema, updateCustomerSchema } from "../validators/order.validator";

const router = Router({ mergeParams: true });

router.post("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), validate(createCustomerSchema), customerController.create);
router.get("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), customerController.list);
router.get("/:customerId", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), customerController.getOne);
router.put(
  "/:customerId",
  requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]),
  validate(updateCustomerSchema),
  customerController.update
);

export default router;
