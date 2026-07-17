import { Router } from "express";
import { invitationController } from "../controllers/invitation.controller";
import { requireBusinessRole } from "../middlewares/tenant.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createInvitationSchema } from "../validators/invitation.validator";

const router = Router({ mergeParams: true });

router.post("/", requireBusinessRole(["OWNER", "MANAGER"]), validate(createInvitationSchema), invitationController.create);
router.get("/", requireBusinessRole(["OWNER", "MANAGER"]), invitationController.list);
router.delete("/:invitationId", requireBusinessRole(["OWNER", "MANAGER"]), invitationController.revoke);

export default router;
