import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./lib/logger";
import authRoutes from "./routes/auth.routes";
import businessRoutes from "./routes/business.routes";
import invitationAcceptRoutes from "./routes/invitation-accept.routes";
import publicStorefrontRoutes from "./routes/public-storefront.routes";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";

export function createApp() {
  const app = express();

  app.use(
    helmet({
      // Default CSP is tuned for pure API responses (no HTML rendered here);
      // this keeps it strict without needing frontend-specific script/style
      // allowances that would only matter if this server served HTML directly.
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"] } },
      crossOriginResourcePolicy: { policy: "same-site" },
    })
  );
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true, // required so the httpOnly refresh cookie is sent
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  // Structured request logging — every request gets a log line with method,
  // path, status, and duration, queryable as JSON in production. Silenced
  // in test to keep test output readable.
  if (env.NODE_ENV !== "test") {
    app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === "/health" } }));
  }

  // General-purpose ceiling against abusive traffic across the whole API,
  // in addition to the tighter, endpoint-specific limiters (login, AI chat,
  // password reset) that already exist on top of this.
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 500,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/api/auth", authRoutes);
  app.use("/api/businesses", businessRoutes);
  app.use("/api/invitations", invitationAcceptRoutes);
  app.use("/api/public", publicStorefrontRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
