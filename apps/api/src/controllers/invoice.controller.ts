import { Request, Response, NextFunction } from "express";
import { invoiceService } from "../services/invoice.service";

export const invoiceController = {
  async generateForOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const invoice = await invoiceService.getOrCreateForOrder(req.membership!.businessId, req.params.orderId);
      res.status(201).json({ invoice });
    } catch (err) {
      next(err);
    }
  },

  async download(req: Request, res: Response, next: NextFunction) {
    try {
      await invoiceService.streamPdf(res, req.membership!.businessId, req.params.invoiceId);
    } catch (err) {
      next(err);
    }
  },
};
