import OpenAI from "openai";
import { env } from "../config/env";
import { getToolByName, toOpenAiToolSpecs } from "./tools";
import { buildSystemPrompt } from "./system-prompt";
import { conversationMemory } from "./memory";
import { ValidationError } from "../utils/errors";

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured — the AI agent requires it.");
  }
  client ??= new OpenAI({ apiKey: env.OPENAI_API_KEY });
  return client;
}

const MODEL = "gpt-4o-mini";
const MAX_ITERATIONS = 5;

export interface AgentTurnResult {
  reply: string | null;
  pendingAction: { toolCallId: string; name: string; args: any } | null;
}

// The core loop: call the model, and if it wants to call a tool, either
// execute it immediately (read-only tools) or pause and hand control back
// to the person (mutating tools) — a mutating call is never silently
// chained into further actions without a human in the loop.
async function runLoop(businessId: string, messages: ChatMessage[]): Promise<AgentTurnResult> {
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await getClient().chat.completions.create({
      model: MODEL,
      messages,
      tools: toOpenAiToolSpecs(),
      // Restricting to one tool call per turn keeps the confirmation flow
      // tractable: at most one pending action shown to the user at a time.
      parallel_tool_calls: false,
    });

    const choice = response.choices[0];
    const assistantMessage = choice.message;
    messages.push(assistantMessage as ChatMessage);

    const toolCall = assistantMessage.tool_calls?.[0];
    if (!toolCall || toolCall.type !== "function") {
      return { reply: assistantMessage.content ?? "", pendingAction: null };
    }

    const tool = getToolByName(toolCall.function.name);
    if (!tool) {
      messages.push({ role: "tool", tool_call_id: toolCall.id, content: `Unknown tool: ${toolCall.function.name}` });
      continue;
    }

    let args: any;
    try {
      args = JSON.parse(toolCall.function.arguments || "{}");
    } catch {
      messages.push({ role: "tool", tool_call_id: toolCall.id, content: "Error: could not parse tool arguments" });
      continue;
    }

    if (tool.mutating) {
      // Pause here. The assistant message with this tool_call is already in
      // `messages` — confirmAction() will resolve it and resume the loop.
      return { reply: assistantMessage.content, pendingAction: { toolCallId: toolCall.id, name: tool.name, args } };
    }

    try {
      // businessId is ALWAYS the authenticated caller's own — never taken
      // from `args`, even if the model somehow included one.
      const result = await tool.execute(businessId, args);
      messages.push({ role: "tool", tool_call_id: toolCall.id, content: JSON.stringify(result) });
    } catch (err: any) {
      messages.push({ role: "tool", tool_call_id: toolCall.id, content: `Error: ${err.message}` });
    }
  }

  return {
    reply: "I wasn't able to finish that within the allowed number of steps — could you rephrase or simplify the request?",
    pendingAction: null,
  };
}

export const agentService = {
  async chat(
    businessId: string,
    businessName: string,
    conversationId: string,
    userMessage: string
  ): Promise<AgentTurnResult> {
    let messages = await conversationMemory.get(businessId, conversationId);
    if (messages.length === 0) {
      messages = [{ role: "system", content: buildSystemPrompt(businessName) }];
    }
    messages.push({ role: "user", content: userMessage });

    const result = await runLoop(businessId, messages);
    await conversationMemory.set(businessId, conversationId, messages);
    return result;
  },

  async confirmAction(
    businessId: string,
    conversationId: string,
    toolCallId: string,
    approve: boolean
  ): Promise<AgentTurnResult> {
    const messages = await conversationMemory.get(businessId, conversationId);
    if (messages.length === 0) throw new ValidationError("Conversation not found or has expired");

    const lastMessage = messages[messages.length - 1] as any;
    const toolCall = lastMessage?.tool_calls?.find((tc: any) => tc.id === toolCallId);
    if (!toolCall) throw new ValidationError("This action is no longer pending confirmation");

    const tool = getToolByName(toolCall.function.name);
    if (!tool) throw new ValidationError("Unknown tool");

    if (approve) {
      try {
        const args = JSON.parse(toolCall.function.arguments || "{}");
        const result = await tool.execute(businessId, args);
        messages.push({ role: "tool", tool_call_id: toolCallId, content: JSON.stringify(result) });
      } catch (err: any) {
        messages.push({ role: "tool", tool_call_id: toolCallId, content: `Error: ${err.message}` });
      }
    } else {
      messages.push({
        role: "tool",
        tool_call_id: toolCallId,
        content: "The user declined this action. Do not retry it.",
      });
    }

    const result = await runLoop(businessId, messages);
    await conversationMemory.set(businessId, conversationId, messages);
    return result;
  },
};
