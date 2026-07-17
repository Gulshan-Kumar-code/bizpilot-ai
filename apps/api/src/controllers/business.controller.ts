import { Request, Response, NextFunction } from "express";
import { businessService } from "../services/business.service";
import { membershipRepository } from "../repositories/membership.repository";

export const businessController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const business = await businessService.create(req.userId!, req.body.name);
      res.status(201).json({ business });
    } catch (err) {
      next(err);
    }
  },

  async listMine(req: Request, res: Response, next: NextFunction) {
    try {
      const memberships = await businessService.listForUser(req.userId!);
      res.status(200).json({ memberships });
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction) {
    res.status(200).json({ businessId: req.membership!.businessId, role: req.membership!.role });
  },

  async listMembers(req: Request, res: Response, next: NextFunction) {
    try {
      const members = await membershipRepository.listMembersForBusiness(req.membership!.businessId);
      res.status(200).json({
        members: members.map((m) => ({ userId: m.user.id, name: m.user.name, email: m.user.email, role: m.role })),
      });
    } catch (err) {
      next(err);
    }
  },
};
