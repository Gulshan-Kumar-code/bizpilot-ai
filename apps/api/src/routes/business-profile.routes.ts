import { Router } from "express";
import { businessProfileController } from "../controllers/business-profile.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { validate } from "../middlewares/validate.middleware";
import { updateBusinessProfileSchema } from "../validators/product.validator";

const router = Router({ mergeParams: true });

router.get("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), businessProfileController.get);
router.put(
  "/",
  requireBusinessRole(["OWNER", "MANAGER"]),
  validate(updateBusinessProfileSchema),
  businessProfileController.update
);

export default router;
