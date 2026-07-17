import { Request, Response, NextFunction } from "express";
import { activityLogService } from "../services/activity-log.service";

export const activityLogController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const logs = await activityLogService.list(req.membership!.businessId);
      res.status(200).json({ logs });
    } catch (err) {
      next(err);
    }
  },
};
