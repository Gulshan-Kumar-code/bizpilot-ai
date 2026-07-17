import { Router } from "express";
import { documentController } from "../controllers/document.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { uploadPdfMiddleware } from "../middlewares/upload.middleware";

const router = Router({ mergeParams: true });

router.post("/", requireBusinessRole(["OWNER", "MANAGER"]), uploadPdfMiddleware, documentController.upload);
router.get("/", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), documentController.list);
router.get("/search", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), documentController.search);
router.get("/:documentId", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), documentController.getOne);
router.delete("/:documentId", requireBusinessRole(["OWNER", "MANAGER"]), documentController.remove);

export default router;
