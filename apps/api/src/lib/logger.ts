import pino from "pino";
import { env } from "../config/env";

// Structured (JSON) logs in production so a log aggregator (Railway's own
// log viewer, or anything ingesting stdout) can filter/query by field —
// pretty-printed in development for human readability instead.
export const logger = pino({
  level: env.NODE_ENV === "production" ? "info" : "debug",
  transport:
    env.NODE_ENV === "production"
      ? undefined
      : { target: "pino-pretty", options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname" } },
});
