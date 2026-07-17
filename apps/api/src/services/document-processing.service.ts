import pdfParse from "pdf-parse";
import { randomUUID } from "crypto";
import { documentRepository } from "../repositories/document.repository";
import { documentChunkRepository } from "../repositories/document-chunk.repository";
import { embeddingService } from "./embedding.service";
import { chunkText } from "../utils/chunking";

export const documentProcessingService = {
  // The full pipeline: fetch the uploaded PDF -> extract text -> chunk ->
  // embed each chunk -> store. Runs as a background job (see
  // jobs/document-worker.ts) so the upload request itself returns instantly
  // instead of blocking on OpenAI + PDF parsing, which can take 10+ seconds
  // for a multi-page manual.
  async process(documentId: string) {
    const doc = await documentRepository.findById(documentId);
    if (!doc) {
      console.error(`[document-processing] document ${documentId} not found`);
      return;
    }

    try {
      const fileRes = await fetch(doc.fileUrl);
      if (!fileRes.ok) throw new Error(`Failed to fetch uploaded file (status ${fileRes.status})`);
      const buffer = Buffer.from(await fileRes.arrayBuffer());

      const parsed = await pdfParse(buffer);
      const chunks = chunkText(parsed.text);

      if (chunks.length === 0) {
        throw new Error("No extractable text found in this PDF (it may be a scanned image without OCR)");
      }

      const embeddings = await embeddingService.embedBatch(chunks);

      // Clear any partial chunks from a previous failed attempt before
      // reinserting, so retries don't leave duplicate/stale chunks behind.
      await documentChunkRepository.deleteForDocument(documentId);

      for (let i = 0; i < chunks.length; i++) {
        await documentChunkRepository.insertChunk({
          id: randomUUID(),
          documentId,
          businessId: doc.businessId,
          chunkIndex: i,
          content: chunks[i],
          embedding: embeddings[i],
        });
      }

      await documentRepository.updateStatus(documentId, "READY");
    } catch (err: any) {
      console.error(`[document-processing] failed for document ${documentId}:`, err.message);
      await documentRepository.updateStatus(documentId, "FAILED", err.message);
    }
  },
};
