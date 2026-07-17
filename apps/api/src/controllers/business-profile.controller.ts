import { Request, Response, NextFunction } from "express";
import { businessProfileService } from "../services/business-profile.service";

export const businessProfileController = {
  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await businessProfileService.get(req.membership!.businessId);
      res.status(200).json({ profile });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await businessProfileService.update(req.membership!.businessId, req.body);
      res.status(200).json({ profile });
    } catch (err) {
      next(err);
    }
  },
};
