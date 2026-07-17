import { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { NotFoundError } from "../utils/errors";

declare global {
  namespace Express {
    interface Request {
      publicBusinessId?: string;
    }
  }
}

// Unlike requireBusinessRole, this has no authentication at all — storefront
// visitors aren't logged in. The business is looked up by its public slug
// (never its internal ID, which customers never see), and every downstream
// query still filters by businessId exactly like the authenticated routes do.
export async function resolvePublicBusiness(req: Request, res: Response, next: NextFunction) {
  const business = await prisma.business.findUnique({ where: { slug: req.params.businessSlug } });
  if (!business) {
    return next(new NotFoundError("Store not found"));
  }
  req.publicBusinessId = business.id;
  next();
}
