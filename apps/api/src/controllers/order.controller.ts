import { Request, Response, NextFunction } from "express";
import { orderService } from "../services/order.service";
import { orderQuerySchema } from "../validators/order.validator";

export const orderController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await orderService.create(req.membership!.businessId, req.body, req.userId);
      res.status(201).json({ order });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = orderQuerySchema.parse(req.query);
      const result = await orderService.list(req.membership!.businessId, query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await orderService.getOne(req.params.orderId, req.membership!.businessId);
      res.status(200).json({ order });
    } catch (err) {
      next(err);
    }
  },

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await orderService.updateStatus(
        req.params.orderId,
        req.membership!.businessId,
        req.body.status,
        req.body.note,
        req.userId
      );
      res.status(200).json({ order });
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await orderService.cancel(req.params.orderId, req.membership!.businessId, req.body?.note, req.userId);
      res.status(200).json({ order });
    } catch (err) {
      next(err);
    }
  },
};
