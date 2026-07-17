import { Queue } from "bullmq";
import { env } from "../config/env";

// BullMQ needs its own ioredis-compatible connection options (not the
// shared `redis` client instance) because it manages connection lifecycle
// (blocking commands, reconnection) differently from a normal cache client.
const connection = { url: env.REDIS_URL };

export const analyticsQueue = new Queue("analytics-rollup", { connection: connection as any });

// Schedules the nightly job once at process startup. BullMQ's repeatable
// jobs are idempotent by (jobId, pattern) — calling this on every server
// restart does not create duplicate schedules.
export async function scheduleNightlyRollup() {
  await analyticsQueue.add(
    "rollup-yesterday-all-businesses",
    {},
    {
      repeat: { pattern: "0 2 * * *" }, // 2:00 AM daily
      jobId: "nightly-analytics-rollup",
    }
  );
}
