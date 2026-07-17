import { initSentry } from "./lib/sentry";
initSentry();

import { startAnalyticsWorker } from "./jobs/analytics-worker";
import { startDocumentWorker } from "./jobs/document-worker";

// Single process running both BullMQ workers. Split into separate processes
// later (e.g. one per queue) if either workload grows enough to need
// independent scaling — starting combined keeps local dev and small
// deployments simple.
startAnalyticsWorker();
startDocumentWorker();
