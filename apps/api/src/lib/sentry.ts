import * as Sentry from "@sentry/node";
import { env } from "../config/env";

// Error tracking is entirely optional: without SENTRY_DSN set, this is a
// no-op and the app behaves exactly as it did in earlier phases (errors
// just go to the logger). Set SENTRY_DSN in production to start capturing
// unhandled exceptions with stack traces and request context.
export function initSentry() {
  if (!env.SENTRY_DSN) return;

  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: env.NODE_ENV === "production" ? 0.1 : 0,
  });
}

export { Sentry };
