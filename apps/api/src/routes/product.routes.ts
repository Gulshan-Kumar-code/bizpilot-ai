import { Router } from "express";
import { productController } from "../controllers/product.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { validate } from "../middlewares/validate.middleware";
import { uploadCsvMiddleware } from "../middlewares/upload-csv.middleware";
import { createProductSchema, updateProductSchema } from "../validators/product.validator";

// mergeParams so :businessId from the parent router is visible here.
const router = Router({ mergeParams: true });

router.post("/", requireBusinessRole(["OWNER", "MANAGER"]), validate(createProductSchema), productController.create);
router.get("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), productController.list);
router.post("/import", requireBusinessRole(["OWNER", "MANAGER"]), uploadCsvMiddleware, productController.importCsv);
router.get("/:productId", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), productController.getOne);
router.put(
  "/:productId",
  requireBusinessRole(["OWNER", "MANAGER"]),
  validate(updateProductSchema),
  productController.update
);
router.delete("/:productId", requireBusinessRole(["OWNER", "MANAGER"]), productController.remove);
router.post(
  "/:productId/upload-signature",
  requireBusinessRole(["OWNER", "MANAGER"]),
  productController.getUploadSignature
);

export default router;
