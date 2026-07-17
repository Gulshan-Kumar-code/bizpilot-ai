import { Router } from "express";
import rateLimit from "express-rate-limit";
import { publicStorefrontController } from "../controllers/public-storefront.controller";
import { resolvePublicBusiness } from "../middlewares/public-business.middleware";

const router = Router({ mergeParams: true });

router.use("/:businessSlug", resolvePublicBusiness);

router.get("/:businessSlug", publicStorefrontController.getStorefront);
router.get("/:businessSlug/categories", publicStorefrontController.listCategories);
router.get("/:businessSlug/products", publicStorefrontController.listProducts);
router.get("/:businessSlug/products/:productId", publicStorefrontController.getProduct);

// Tighter limit on order creation specifically — this is an unauthenticated
// write endpoint, the one place in the whole API where anyone on the
// internet can create real database rows without an account. Rate limiting
// is a mitigation, not a complete solution — see the README note on this.
const publicOrderLimiter = rateLimit({ windowMs: 60 * 1000, max: 5, standardHeaders: true, legacyHeaders: false });
router.post("/:businessSlug/orders", publicOrderLimiter, publicStorefrontController.createOrder);

export default router;
