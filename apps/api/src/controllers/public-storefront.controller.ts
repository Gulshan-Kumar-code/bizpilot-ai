import { Request, Response, NextFunction } from "express";
import { publicStorefrontService } from "../services/public-storefront.service";
import { publicProductQuerySchema, publicOrderSchema } from "../validators/public.validator";

export const publicStorefrontController = {
  async getStorefront(req: Request, res: Response, next: NextFunction) {
    try {
      const storefront = await publicStorefrontService.getStorefront(req.publicBusinessId!);
      res.status(200).json({ storefront });
    } catch (err) {
      next(err);
    }
  },

  async listCategories(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await publicStorefrontService.listCategories(req.publicBusinessId!);
      res.status(200).json({ categories });
    } catch (err) {
      next(err);
    }
  },

  async listProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const query = publicProductQuerySchema.parse(req.query);
      const result = await publicStorefrontService.listProducts(req.publicBusinessId!, query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await publicStorefrontService.getProduct(req.publicBusinessId!, req.params.productId);
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  },

  async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const input = publicOrderSchema.parse(req.body);
      const order = await publicStorefrontService.createOrder(req.publicBusinessId!, input);
      res.status(201).json({ order: { id: order.id, total: order.total, status: order.status } });
    } catch (err) {
      next(err);
    }
  },
};
