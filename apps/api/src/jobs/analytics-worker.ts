import { Worker } from "bullmq";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { analyticsService } from "../services/analytics.service";

const connection = { url: env.REDIS_URL };

// Runs as a SEPARATE process from the API server (see package.json's
// "worker" script) — analytics rollups shouldn't compete with HTTP request
// handling for the same event loop, and a crash in the worker shouldn't
// take down the API.
export function startAnalyticsWorker() {
  const worker = new Worker(
    "analytics-rollup",
    async () => {
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);

      const businesses = await prisma.business.findMany({ select: { id: true } });
      for (const business of businesses) {
        await analyticsService.rollupDay(business.id, yesterday);
      }
      console.log(
        `[analytics-worker] rolled up ${businesses.length} businesses for ${yesterday.toISOString().slice(0, 10)}`
      );
    },
    { connection: connection as any }
  );

  worker.on("failed", (job, err) => {
    console.error(`[analytics-worker] job ${job?.id} failed:`, err);
  });

  console.log("📊 Analytics rollup worker started");
  return worker;
}
