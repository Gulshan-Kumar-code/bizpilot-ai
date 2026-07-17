import { Request, Response, NextFunction } from "express";
import { authService } from "../services/auth.service";
import { userRepository } from "../repositories/user.repository";
import { env } from "../config/env";
import { UnauthorizedError } from "../utils/errors";
import { setCsrfCookie } from "../middlewares/csrf.middleware";

const REFRESH_COOKIE_NAME = "bp_refresh";

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true, // not readable from JS -> mitigates XSS token theft
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    domain: env.COOKIE_DOMAIN,
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    path: "/api/auth",
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
  res.clearCookie("bp_csrf", { path: "/" });
}

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { accessToken, refreshToken } = await authService.register(req.body);
      setRefreshCookie(res, refreshToken);
      setCsrfCookie(res);
      res.status(201).json({ accessToken });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { accessToken, refreshToken } = await authService.login(req.body);
      setRefreshCookie(res, refreshToken);
      setCsrfCookie(res);
      res.status(200).json({ accessToken });
    } catch (err) {
      next(err);
    }
  },

  async googleLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const { accessToken, refreshToken } = await authService.loginWithGoogle(req.body.idToken);
      setRefreshCookie(res, refreshToken);
      setCsrfCookie(res);
      res.status(200).json({ accessToken });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const presented = req.cookies?.[REFRESH_COOKIE_NAME];
      if (!presented) throw new UnauthorizedError("No refresh token provided");

      const { accessToken, refreshToken } = await authService.refresh(presented);
      setRefreshCookie(res, refreshToken);
      setCsrfCookie(res);
      res.status(200).json({ accessToken });
    } catch (err) {
      clearRefreshCookie(res);
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const presented = req.cookies?.[REFRESH_COOKIE_NAME];
      if (presented) await authService.logout(presented);
      clearRefreshCookie(res);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const rawToken = await authService.requestPasswordReset(req.body.email);
      if (rawToken) {
        // Phase 1: log instead of sending real email. Wire up an email
        // service (Resend/SendGrid) here in a later notifications phase.
        console.log(`[password-reset] token for ${req.body.email}: ${rawToken}`);
      }
      // Always 200 regardless of whether the account exists.
      res.status(200).json({ message: "If that email exists, a reset link has been sent." });
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.resetPassword(req.body.token, req.body.newPassword);
      res.status(200).json({ message: "Password has been reset. Please log in." });
    } catch (err) {
      next(err);
    }
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userRepository.findById(req.userId!);
      if (!user) throw new UnauthorizedError();
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  },
};
