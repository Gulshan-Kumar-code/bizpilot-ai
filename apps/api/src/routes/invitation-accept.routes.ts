import { Router } from "express";
import { invitationController } from "../controllers/invitation.controller";
import { requireAuth } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { acceptInvitationSchema } from "../validators/invitation.validator";

const router = Router();

router.post("/accept", requireAuth, validate(acceptInvitationSchema), invitationController.accept);

export default router;
