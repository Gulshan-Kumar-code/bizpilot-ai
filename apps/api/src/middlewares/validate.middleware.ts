import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import { ValidationError } from "../utils/errors";

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new ValidationError("Invalid input", result.error.flatten().fieldErrors));
    }
    req.body = result.data;
    next();
  };
}

// Separate from validate() because req.query is a getter-only property on
// some Express/Node versions — we attach the parsed result to req.validatedQuery
// instead of reassigning req.query.
export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new ValidationError("Invalid query parameters", result.error.flatten().fieldErrors));
    }
    (req as any).validatedQuery = result.data;
    next();
  };
}
