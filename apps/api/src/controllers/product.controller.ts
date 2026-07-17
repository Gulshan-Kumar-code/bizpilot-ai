import { Request, Response, NextFunction } from "express";
import { productService } from "../services/product.service";
import { uploadService } from "../services/upload.service";
import { productImportService } from "../services/product-import.service";
import { productQuerySchema } from "../validators/product.validator";
import { ValidationError } from "../utils/errors";

export const productController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.create(req.membership!.businessId, req.body);
      res.status(201).json({ product });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = productQuerySchema.parse(req.query);
      const result = await productService.list(req.membership!.businessId, query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.getOne(req.params.productId, req.membership!.businessId);
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.update(req.params.productId, req.membership!.businessId, req.body);
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await productService.delete(req.params.productId, req.membership!.businessId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  // Returns a signed Cloudinary payload — the actual image bytes go straight
  // from the browser to Cloudinary, never through our server.
  async getUploadSignature(req: Request, res: Response, next: NextFunction) {
    try {
      const params = uploadService.createSignedUploadParams(req.membership!.businessId, req.params.productId);
      res.status(200).json(params);
    } catch (err) {
      next(err);
    }
  },

  async importCsv(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new ValidationError("No CSV file was uploaded");
      const result = await productImportService.importFromCsv(req.membership!.businessId, req.file.buffer);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
