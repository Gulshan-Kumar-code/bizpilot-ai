import { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import { membershipRepository } from "../repositories/membership.repository";
import { ForbiddenError, UnauthorizedError } from "../utils/errors";

declare global {
  namespace Express {
    interface Request {
      membership?: { businessId: string; role: Role };
    }
  }
}

// This is the core multi-tenancy guard. It NEVER trusts a businessId sent
// in the request body — only the :businessId route param, resolved against
// the caller's actual Membership row. This is what prevents User A from
// acting on Business B's data just by changing an ID in the request.
export function requireBusinessRole(allowedRoles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.userId) {
      return next(new UnauthorizedError());
    }

    const businessId = req.params.businessId;
    if (!businessId) {
      return next(new ForbiddenError("Missing business context"));
    }

    const membership = await membershipRepository.findForUserAndBusiness(req.userId, businessId);

    if (!membership) {
      // Same 403 whether the business doesn't exist or the user isn't a
      // member — don't reveal which businesses exist to non-members.
      return next(new ForbiddenError("You do not have access to this business"));
    }

    if (!allowedRoles.includes(membership.role)) {
      return next(new ForbiddenError(`This action requires one of: ${allowedRoles.join(", ")}`));
    }

    req.membership = { businessId, role: membership.role };
    next();
  };
}
