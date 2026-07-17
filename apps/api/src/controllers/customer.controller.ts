import { Request, Response, NextFunction } from "express";
import { customerService } from "../services/customer.service";

export const customerController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await customerService.create(req.membership!.businessId, req.body);
      res.status(201).json({ customer });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const search = typeof req.query.search === "string" ? req.query.search : undefined;
      const customers = await customerService.list(req.membership!.businessId, search);
      res.status(200).json({ customers });
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await customerService.getOne(req.params.customerId, req.membership!.businessId);
      res.status(200).json({ customer });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await customerService.update(req.params.customerId, req.membership!.businessId, req.body);
      res.status(200).json({ customer });
    } catch (err) {
      next(err);
    }
  },
};
