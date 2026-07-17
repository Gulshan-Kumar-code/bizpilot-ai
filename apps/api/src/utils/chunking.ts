// Rough token estimate (no tokenizer dependency needed for chunk sizing):
// ~4 characters per token is a standard approximation for English text.
const CHARS_PER_TOKEN = 4;
const CHUNK_TOKENS = 500;
const OVERLAP_TOKENS = 50;

export function chunkText(text: string): string[] {
  const chunkSize = CHUNK_TOKENS * CHARS_PER_TOKEN;
  const overlapSize = OVERLAP_TOKENS * CHARS_PER_TOKEN;

  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < normalized.length) {
    const end = Math.min(start + chunkSize, normalized.length);
    chunks.push(normalized.slice(start, end));
    if (end >= normalized.length) break;
    // Overlap so a sentence split across a chunk boundary still has full
    // context available in at least one chunk during retrieval.
    start = end - overlapSize;
  }

  return chunks;
}
