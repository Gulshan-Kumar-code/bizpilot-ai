import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}

export const documentChunkRepository = {
  async insertChunk(params: {
    id: string;
    documentId: string;
    businessId: string;
    chunkIndex: number;
    content: string;
    embedding: number[];
  }) {
    // Raw INSERT because Prisma Client has no typed API for pgvector columns.
    // The embedding array is formatted as a pgvector literal and cast with
    // ::vector — content and IDs stay as normal bound parameters (safe from
    // injection); only the numeric embedding array is string-interpolated,
    // and it's already validated as number[] by the OpenAI SDK response type.
    await prisma.$executeRaw`
      INSERT INTO "DocumentChunk" (id, "documentId", "businessId", "chunkIndex", content, embedding, "createdAt")
      VALUES (
        ${params.id},
        ${params.documentId},
        ${params.businessId},
        ${params.chunkIndex},
        ${params.content},
        ${toVectorLiteral(params.embedding)}::vector,
        now()
      )
    `;
  },

  deleteForDocument(documentId: string) {
    return prisma.documentChunk.deleteMany({ where: { documentId } });
  },

  // Cosine-similarity search (pgvector's <=> operator = cosine distance,
  // so ORDER BY ascending = most similar first), STRICTLY filtered by
  // businessId — this is the tenant boundary for vector search, exactly
  // like every other query in this codebase. A business's documents must
  // never leak into another business's AI answers.
  async searchSimilar(businessId: string, queryEmbedding: number[], limit = 5) {
    const vectorLiteral = toVectorLiteral(queryEmbedding);
    return prisma.$queryRaw<
      { id: string; documentId: string; content: string; distance: number }[]
    >`
      SELECT id, "documentId", content, embedding <=> ${vectorLiteral}::vector AS distance
      FROM "DocumentChunk"
      WHERE "businessId" = ${businessId}
      ORDER BY embedding <=> ${vectorLiteral}::vector
      LIMIT ${limit}
    `;
  },
};
