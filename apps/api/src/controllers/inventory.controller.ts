import { Request, Response, NextFunction } from "express";
import { inventoryService } from "../services/inventory.service";

export const inventoryController = {
  async listLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const productId = typeof req.query.productId === "string" ? req.query.productId : undefined;
      const logs = productId
        ? await inventoryService.listLogsForProduct(req.membership!.businessId, productId)
        : await inventoryService.listRecentLogs(req.membership!.businessId);
      res.status(200).json({ logs });
    } catch (err) {
      next(err);
    }
  },

  async lowStock(req: Request, res: Response, next: NextFunction) {
    try {
      const products = await inventoryService.lowStock(req.membership!.businessId);
      res.status(200).json({ products });
    } catch (err) {
      next(err);
    }
  },

  async adjust(req: Request, res: Response, next: NextFunction) {
    try {
      const { productId, change, note } = req.body;
      const product = await inventoryService.adjust(req.membership!.businessId, productId, change, note);
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  },
};
