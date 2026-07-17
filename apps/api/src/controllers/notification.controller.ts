import { Request, Response, NextFunction } from "express";
import { notificationService } from "../services/notification.service";

export const notificationController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const notifications = await notificationService.listForUser(req.membership!.businessId, req.userId!);
      res.status(200).json({ notifications });
    } catch (err) {
      next(err);
    }
  },

  async markRead(req: Request, res: Response, next: NextFunction) {
    try {
      await notificationService.markRead(req.params.notificationId, req.userId!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  async markAllRead(req: Request, res: Response, next: NextFunction) {
    try {
      await notificationService.markAllRead(req.membership!.businessId, req.userId!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};
