import { redis } from "../lib/redis";
import type OpenAI from "openai";

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

const TTL_SECONDS = 60 * 60 * 2; // 2 hours of inactivity and the conversation resets

function key(businessId: string, conversationId: string): string {
  return `ai:conversation:${businessId}:${conversationId}`;
}

export const conversationMemory = {
  async get(businessId: string, conversationId: string): Promise<ChatMessage[]> {
    const raw = await redis.get(key(businessId, conversationId));
    return raw ? JSON.parse(raw) : [];
  },

  async set(businessId: string, conversationId: string, messages: ChatMessage[]): Promise<void> {
    await redis.set(key(businessId, conversationId), JSON.stringify(messages), "EX", TTL_SECONDS);
  },
};
