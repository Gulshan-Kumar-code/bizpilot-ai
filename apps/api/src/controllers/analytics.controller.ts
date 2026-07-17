import { Request, Response, NextFunction } from "express";
import { analyticsService } from "../services/analytics.service";

export const analyticsController = {
  async getDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const range = typeof req.query.range === "string" ? req.query.range : "7d";
      const dashboard = await analyticsService.getDashboard(req.membership!.businessId, range);
      res.status(200).json(dashboard);
    } catch (err) {
      next(err);
    }
  },
};
