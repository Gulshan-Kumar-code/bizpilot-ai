import { api } from "./api";

export interface PendingAction {
  toolCallId: string;
  name: string;
  args: Record<string, unknown>;
}

export interface AgentResponse {
  conversationId: string;
  reply: string | null;
  pendingAction: PendingAction | null;
}

export const aiApi = {
  chat: (businessId: string, message: string, conversationId?: string) =>
    api.post(`/businesses/${businessId}/ai/chat`, { message, conversationId }).then((res) => res.data as AgentResponse),

  confirm: (businessId: string, conversationId: string, toolCallId: string, approve: boolean) =>
    api
      .post(`/businesses/${businessId}/ai/confirm`, { conversationId, toolCallId, approve })
      .then((res) => res.data as AgentResponse),
};
