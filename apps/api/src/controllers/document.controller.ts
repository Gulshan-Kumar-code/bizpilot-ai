import { Request, Response, NextFunction } from "express";
import { documentService } from "../services/document.service";
import { ValidationError } from "../utils/errors";

export const documentController = {
  async upload(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new ValidationError("No file was uploaded");
      const document = await documentService.upload(req.membership!.businessId, {
        buffer: req.file.buffer,
        originalname: req.file.originalname,
      });
      res.status(201).json({ document });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const documents = await documentService.list(req.membership!.businessId);
      res.status(200).json({ documents });
    } catch (err) {
      next(err);
    }
  },

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const document = await documentService.getOne(req.params.documentId, req.membership!.businessId);
      res.status(200).json({ document });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await documentService.delete(req.params.documentId, req.membership!.businessId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  async search(req: Request, res: Response, next: NextFunction) {
    try {
      const query = typeof req.query.q === "string" ? req.query.q : "";
      if (!query.trim()) throw new ValidationError("Query parameter 'q' is required");
      const results = await documentService.search(req.membership!.businessId, query);
      res.status(200).json({ results });
    } catch (err) {
      next(err);
    }
  },
};
