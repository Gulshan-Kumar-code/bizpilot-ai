import { NextFunction, Request, Response } from "express";
import crypto from "crypto";
import { env } from "../config/env";
import { UnauthorizedError } from "../utils/errors";

const CSRF_COOKIE_NAME = "bp_csrf";

// Double-submit cookie pattern: the refresh/logout endpoints authenticate
// via an httpOnly cookie, which SameSite=Lax mostly protects against CSRF
// for state-changing POSTs — but "mostly" isn't "always" (older browsers,
// proxy misconfigurations, etc). This adds a second, explicit check: a
// readable CSRF cookie must match a header the frontend sends, which a
// cross-site attacker's page cannot read or forge, since it can't read
// cookies set on this domain from a different origin.
export function setCsrfCookie(res: Response): string {
  const token = crypto.randomBytes(32).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // must be readable by frontend JS to echo back as a header
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
  return token;
}

export function requireCsrf(req: Request, res: Response, next: NextFunction) {
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers["x-csrf-token"];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(new UnauthorizedError("Missing or invalid CSRF token"));
  }
  next();
}
