import { Request, Response, NextFunction } from "express";
import { categoryService } from "../services/category.service";

export const categoryController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const category = await categoryService.create(req.membership!.businessId, req.body.name);
      res.status(201).json({ category });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await categoryService.list(req.membership!.businessId);
      res.status(200).json({ categories });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await categoryService.delete(req.params.categoryId, req.membership!.businessId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};
