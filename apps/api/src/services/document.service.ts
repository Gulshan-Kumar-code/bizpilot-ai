import { documentRepository } from "../repositories/document.repository";
import { documentChunkRepository } from "../repositories/document-chunk.repository";
import { uploadService } from "./upload.service";
import { embeddingService } from "./embedding.service";
import { enqueueDocumentProcessing } from "../queues/document.queue";
import { NotFoundError } from "../utils/errors";

export const documentService = {
  async upload(businessId: string, file: { buffer: Buffer; originalname: string }) {
    const fileUrl = await uploadService.uploadRawFile(businessId, file.buffer, file.originalname);
    const document = await documentRepository.create(businessId, file.originalname, fileUrl);

    // Processing (PDF parsing + embeddings) happens asynchronously — the
    // upload response comes back immediately with status PROCESSING, and
    // the frontend polls for it to flip to READY/FAILED.
    await enqueueDocumentProcessing(document.id);

    return document;
  },

  list(businessId: string) {
    return documentRepository.listForBusiness(businessId);
  },

  async getOne(id: string, businessId: string) {
    const doc = await documentRepository.findByIdScoped(id, businessId);
    if (!doc) throw new NotFoundError("Document not found");
    return doc;
  },

  async delete(id: string, businessId: string) {
    const result = await documentRepository.deleteScoped(id, businessId);
    if (result.count === 0) throw new NotFoundError("Document not found");
  },

  // The tool the AI agent (Phase 7) will call as searchKnowledgeBase().
  // businessId is always the caller's own — never trust a businessId that
  // might be supplied by an LLM tool-call argument.
  async search(businessId: string, query: string, limit = 5) {
    const queryEmbedding = await embeddingService.embed(query);
    const results = await documentChunkRepository.searchSimilar(businessId, queryEmbedding, limit);
    return results.map((r) => ({
      documentId: r.documentId,
      content: r.content,
      relevance: 1 - r.distance,
    }));
  },
};
