import OpenAI from "openai";
import { env } from "../config/env";

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured — document processing requires it.");
  }
  client ??= new OpenAI({ apiKey: env.OPENAI_API_KEY });
  return client;
}

const EMBEDDING_MODEL = "text-embedding-3-small"; // 1536 dimensions — matches the vector(1536) column

export const embeddingService = {
  async embed(text: string): Promise<number[]> {
    const res = await getClient().embeddings.create({ model: EMBEDDING_MODEL, input: text });
    return res.data[0].embedding;
  },

  // Batches multiple chunks into one API call where possible — cheaper and
  // faster than embedding one chunk at a time for a multi-page document.
  async embedBatch(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    const res = await getClient().embeddings.create({ model: EMBEDDING_MODEL, input: texts });
    return res.data.map((d) => d.embedding);
  },
};
