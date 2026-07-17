import { Request, Response, NextFunction } from "express";
import { invitationService } from "../services/invitation.service";
import { userRepository } from "../repositories/user.repository";
import { UnauthorizedError } from "../utils/errors";

export const invitationController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { invitation } = await invitationService.create(
        req.membership!.businessId,
        req.membership!.role,
        req.body.email,
        req.body.role,
        req.userId
      );
      res.status(201).json({
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const invitations = await invitationService.listPending(req.membership!.businessId);
      res.status(200).json({ invitations });
    } catch (err) {
      next(err);
    }
  },

  async revoke(req: Request, res: Response, next: NextFunction) {
    try {
      await invitationService.revoke(req.params.invitationId, req.membership!.businessId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  // Not business-scoped: acceptance happens by any authenticated user
  // presenting a valid token, so this sits outside requireBusinessRole.
  async accept(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userRepository.findById(req.userId!);
      if (!user) throw new UnauthorizedError();

      const businessId = await invitationService.accept(req.body.token, req.userId!, user.email);
      res.status(200).json({ businessId });
    } catch (err) {
      next(err);
    }
  },
};
