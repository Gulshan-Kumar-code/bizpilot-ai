import { Router } from "express";
import { businessController } from "../controllers/business.controller";
import { requireAuth } from "../middlewares/auth.middleware";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createBusinessSchema } from "../validators/auth.validator";
import productRoutes from "./product.routes";
import categoryRoutes from "./category.routes";
import businessProfileRoutes from "./business-profile.routes";
import customerRoutes from "./customer.routes";
import orderRoutes from "./order.routes";
import inventoryRoutes from "./inventory.routes";
import invoiceRoutes from "./invoice.routes";
import analyticsRoutes from "./analytics.routes";
import documentRoutes from "./document.routes";
import aiRoutes from "./ai.routes";
import invitationRoutes from "./invitation.routes";
import activityLogRoutes from "./activity-log.routes";
import notificationRoutes from "./notification.routes";

const router = Router();

router.use(requireAuth);

router.post("/", validate(createBusinessSchema), businessController.create);
router.get("/", businessController.listMine);
router.get("/:businessId", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), businessController.getOne);
router.get("/:businessId/members", requireBusinessRole(["OWNER", "MANAGER", "EMPLOYEE"]), businessController.listMembers);

// Every nested router below re-checks role via requireBusinessRole internally,
// scoped per-route (e.g. write routes require OWNER/MANAGER, reads allow EMPLOYEE too).
router.use("/:businessId/profile", businessProfileRoutes);
router.use("/:businessId/categories", categoryRoutes);
router.use("/:businessId/products", productRoutes);
router.use("/:businessId/customers", customerRoutes);
router.use("/:businessId/orders", orderRoutes);
router.use("/:businessId/inventory", inventoryRoutes);
router.use("/:businessId/invoices", invoiceRoutes);
router.use("/:businessId/analytics", analyticsRoutes);
router.use("/:businessId/documents", documentRoutes);
router.use("/:businessId/ai", aiRoutes);
router.use("/:businessId/invitations", invitationRoutes);
router.use("/:businessId/activity-logs", activityLogRoutes);
router.use("/:businessId/notifications", notificationRoutes);

export default router;
