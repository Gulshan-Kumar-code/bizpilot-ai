import jwt from "jsonwebtoken";
import crypto from "crypto";
import { env } from "../config/env";

export interface AccessTokenPayload {
  userId: string;
}

// Access token payload is deliberately minimal — NO role or businessId here.
// Roles are looked up fresh from the Membership table on every request,
// so a permission change takes effect immediately instead of waiting
// for the token to expire.
export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

// Refresh tokens are random opaque strings (not JWTs) so that revocation
// is a simple DB lookup rather than requiring a blocklist for JWT-based tokens.
export function generateRefreshTokenValue(): string {
  return crypto.randomBytes(48).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateTokenFamily(): string {
  return crypto.randomUUID();
}
