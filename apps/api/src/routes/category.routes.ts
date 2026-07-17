import { Router } from "express";
import { categoryController } from "../controllers/category.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createCategorySchema } from "../validators/product.validator";

const router = Router({ mergeParams: true });

router.post("/", requireBusinessRole(["OWNER", "MANAGER"]), validate(createCategorySchema), categoryController.create);
router.get("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), categoryController.list);
router.delete("/:categoryId", requireBusinessRole(["OWNER", "MANAGER"]), categoryController.remove);

export default router;
