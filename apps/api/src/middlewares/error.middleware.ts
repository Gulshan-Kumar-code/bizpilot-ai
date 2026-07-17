import { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { AppError, ValidationError } from "../utils/errors";
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { Sentry } from "../lib/sentry";

// Express requires exactly 4 params for an error-handling middleware to be recognized.
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) {
  if (err instanceof MulterError) {
    return res.status(422).json({ error: { code: "UPLOAD_ERROR", message: err.message } });
  }

  if (err instanceof ValidationError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
  }

  // Never leak internal error details/stack traces in production responses.
  logger.error({ err }, "unhandled error");
  Sentry.captureException(err);
  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong",
      ...(env.NODE_ENV !== "production" && err instanceof Error ? { debug: err.message } : {}),
    },
  });
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: `Route ${req.method} ${req.path} not found` } });
}
