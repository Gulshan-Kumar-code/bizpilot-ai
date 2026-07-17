import { Queue } from "bullmq";
import { env } from "../config/env";

const connection = { url: env.REDIS_URL };

export const documentQueue = new Queue("document-processing", { connection: connection as any });

export async function enqueueDocumentProcessing(documentId: string) {
  await documentQueue.add("process-document", { documentId });
}
