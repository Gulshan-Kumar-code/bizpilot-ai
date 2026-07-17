import { initSentry } from "./lib/sentry";
initSentry();

import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./lib/prisma";
import { logger } from "./lib/logger";
import { scheduleNightlyRollup } from "./queues/analytics.queue";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`🚀 BizPilot AI API running on port ${env.PORT} [${env.NODE_ENV}]`);
});

// Registers the repeatable job definition in Redis. This does NOT run the
// job itself — that requires `npm run dev:worker` running separately.
// Failure here (e.g. Redis briefly unavailable at boot) shouldn't crash
// the API, so it's a fire-and-forget with logging only.
scheduleNightlyRollup().catch((err) => {
  logger.error({ err }, "failed to schedule nightly analytics rollup");
});

// Graceful shutdown — important once this runs behind Railway/Docker,
// where SIGTERM is sent on every deploy.
async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
