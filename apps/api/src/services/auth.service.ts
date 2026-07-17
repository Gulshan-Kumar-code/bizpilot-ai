import bcrypt from "bcrypt";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import { userRepository } from "../repositories/user.repository";
import { tokenRepository } from "../repositories/token.repository";
import {
  signAccessToken,
  verifyAccessToken,
  generateRefreshTokenValue,
  hashToken,
  generateTokenFamily,
} from "../utils/tokens";
import { ConflictError, UnauthorizedError } from "../utils/errors";
import { env } from "../config/env";
import { emailService } from "./email.service";
import type { RegisterInput, LoginInput } from "../validators/auth.validator";

const BCRYPT_ROUNDS = 12;
const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

async function issueTokenPair(userId: string, family: string = generateTokenFamily()): Promise<TokenPair> {
  const accessToken = signAccessToken({ userId });
  const refreshToken = generateRefreshTokenValue();

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + env.REFRESH_TOKEN_TTL_DAYS);

  await tokenRepository.createRefreshToken({
    tokenHash: hashToken(refreshToken),
    family,
    userId,
    expiresAt,
  });

  return { accessToken, refreshToken };
}

export const authService = {
  async register(input: RegisterInput): Promise<{ userId: string } & TokenPair> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      // Deliberately vague to avoid confirming which emails are registered
      // via a *different* error than login — but registration UX generally
      // needs this to be explicit, unlike login.
      throw new ConflictError("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await userRepository.createWithPassword({
      name: input.name,
      email: input.email,
      passwordHash,
    });

    const tokens = await issueTokenPair(user.id);
    return { userId: user.id, ...tokens };
  },

  async login(input: LoginInput): Promise<{ userId: string } & TokenPair> {
    const user = await userRepository.findByEmail(input.email);

    // Generic error for both "no such user" and "wrong password" — prevents
    // account enumeration. Always run bcrypt.compare even when user is null
    // (against a dummy hash) so response timing doesn't leak existence either.
    const dummyHash = "$2b$12$CwTycUXWue0Thq9StjUM0uJ8n1Nv5m1YB.CoIYRAgSTTFJHYOB2Uu";
    const isValid = await bcrypt.compare(input.password, user?.passwordHash ?? dummyHash);

    if (!user || !user.passwordHash || !isValid) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const tokens = await issueTokenPair(user.id);
    return { userId: user.id, ...tokens };
  },

  async loginWithGoogle(idToken: string): Promise<{ userId: string } & TokenPair> {
    if (!googleClient) {
      throw new UnauthorizedError("Google login is not configured");
    }

    const ticket = await googleClient.verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      throw new UnauthorizedError("Invalid Google token");
    }

    let user = await userRepository.findByGoogleId(payload.sub);
    if (!user) {
      // Link by email if the user already registered via password first.
      const existingByEmail = await userRepository.findByEmail(payload.email);
      user =
        existingByEmail ??
        (await userRepository.createWithGoogle({
          name: payload.name ?? payload.email.split("@")[0],
          email: payload.email,
          googleId: payload.sub,
          avatarUrl: payload.picture,
          isVerified: true,
        }));
    }

    const tokens = await issueTokenPair(user.id);
    return { userId: user.id, ...tokens };
  },

  // Refresh token rotation: every refresh call issues a brand new refresh
  // token and revokes the old one. If a revoked/expired token is presented
  // again, that's a strong signal of theft — revoke the ENTIRE family.
  async refresh(presentedToken: string): Promise<TokenPair> {
    const tokenHash = hashToken(presentedToken);
    const record = await tokenRepository.findByHash(tokenHash);

    if (!record) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    if (record.revoked || record.expiresAt < new Date()) {
      await tokenRepository.revokeFamily(record.family);
      throw new UnauthorizedError("Session expired, please log in again");
    }

    await tokenRepository.revoke(tokenHash);
    return issueTokenPair(record.userId, record.family);
  },

  async logout(presentedToken: string): Promise<void> {
    const tokenHash = hashToken(presentedToken);
    const record = await tokenRepository.findByHash(tokenHash);
    if (record) {
      await tokenRepository.revokeFamily(record.family);
    }
  },

  async requestPasswordReset(email: string): Promise<string | null> {
    const user = await userRepository.findByEmail(email);
    // Always return success to the caller regardless of whether the user
    // exists (prevents email enumeration) — the controller doesn't leak this.
    if (!user) return null;

    const rawToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 min

    await tokenRepository.createPasswordResetToken({
      tokenHash: hashToken(rawToken),
      userId: user.id,
      expiresAt,
    });

    const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${rawToken}`;
    const { subject, html } = emailService.passwordResetEmail(resetUrl);
    emailService.send({ to: email, subject, html }).catch((err) => console.error("[email] send failed:", err.message));

    return rawToken; // controller still logs this too, as a local-dev fallback
  },

  async resetPassword(rawToken: string, newPassword: string): Promise<void> {
    const record = await tokenRepository.findPasswordResetToken(hashToken(rawToken));
    if (!record || record.used || record.expiresAt < new Date()) {
      throw new UnauthorizedError("Reset link is invalid or has expired");
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await userRepository.updatePassword(record.userId, passwordHash);
    await tokenRepository.markPasswordResetTokenUsed(record.id);
  },

  verifyAccessToken,
};
