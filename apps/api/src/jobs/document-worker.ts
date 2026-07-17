import { Worker, Job } from "bullmq";
import { env } from "../config/env";
import { documentProcessingService } from "../services/document-processing.service";

const connection = { url: env.REDIS_URL };

export function startDocumentWorker() {
  const worker = new Worker(
    "document-processing",
    async (job: Job) => {
      const { documentId } = job.data as { documentId: string };
      await documentProcessingService.process(documentId);
    },
    { connection: connection as any, concurrency: 2 } // OpenAI rate limits — don't process too many PDFs in parallel
  );

  worker.on("failed", (job, err) => {
    console.error(`[document-worker] job ${job?.id} failed:`, err);
  });

  console.log("📄 Document processing worker started");
  return worker;
}
