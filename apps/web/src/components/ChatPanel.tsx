import { useState, useRef, useEffect } from "react";
import { aiApi, PendingAction } from "../services/ai.service";

interface ChatEntry {
  role: "user" | "assistant";
  content: string;
  pendingAction?: PendingAction;
  resolvedAction?: "approved" | "declined";
}

const ACTION_LABELS: Record<string, (args: any) => string> = {
  createOrder: (args) => `Create an order for customer ${args.customerId} with ${args.items?.length ?? 0} item(s)`,
  updateInventory: (args) => `Adjust stock for product ${args.productId} by ${args.change > 0 ? "+" : ""}${args.change}`,
  generateInvoice: (args) => `Generate an invoice for order ${args.orderId}`,
};

export function ChatPanel({ businessId, compact = false }: { businessId: string; compact?: boolean }) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries]);

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const userMessage = input;
    setInput("");
    setError(null);
    setEntries((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const res = await aiApi.chat(businessId, userMessage, conversationId);
      setConversationId(res.conversationId);
      setEntries((prev) => [
        ...prev,
        { role: "assistant", content: res.reply ?? "", pendingAction: res.pendingAction ?? undefined },
      ]);
    } catch (err: any) {
      setError(
        err?.response?.status === 500
          ? "The AI agent needs an OpenAI API key configured on the server to respond."
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function resolveAction(entryIndex: number, action: PendingAction, approve: boolean) {
    setLoading(true);
    setError(null);
    try {
      const res = await aiApi.confirm(businessId, conversationId!, action.toolCallId, approve);
      setEntries((prev) => {
        const updated = [...prev];
        updated[entryIndex] = { ...updated[entryIndex], resolvedAction: approve ? "approved" : "declined" };
        return [
          ...updated,
          { role: "assistant", content: res.reply ?? "", pendingAction: res.pendingAction ?? undefined },
        ];
      });
    } catch {
      setError("Couldn't process that confirmation. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className={`flex-1 overflow-y-auto space-y-3 ${compact ? "p-4" : "p-8"}`}>
        {entries.length === 0 && (
          <div className="text-sm text-base-400 max-w-md">
            Try: "What's our revenue this week?", "Do we have red dresses in stock?", or "Create an
            order for [customer] with 2 of [product]".
          </div>
        )}

        {entries.map((entry, i) => (
          <div key={i} className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                entry.role === "user"
                  ? "bg-gold text-base-950 font-medium"
                  : "bg-base-800 border border-base-700 text-base-100"
              }`}
            >
              {entry.content && <p className="whitespace-pre-wrap">{entry.content}</p>}

              {entry.pendingAction && !entry.resolvedAction && (
                <div className="mt-3 rounded-lg border border-gold-700 bg-base-900/60 p-3">
                  <p className="text-gold-400 text-xs mb-2">
                    {ACTION_LABELS[entry.pendingAction.name]?.(entry.pendingAction.args) ??
                      `Run ${entry.pendingAction.name}?`}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => resolveAction(i, entry.pendingAction!, true)}
                      disabled={loading}
                      className="rounded-md bg-good text-base-950 hover:brightness-95 disabled:opacity-60 px-3 py-1 text-xs font-medium"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => resolveAction(i, entry.pendingAction!, false)}
                      disabled={loading}
                      className="rounded-md border border-base-600 hover:bg-base-800 disabled:opacity-60 px-3 py-1 text-xs text-base-200"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {entry.resolvedAction && (
                <p className={`text-xs mt-2 ${entry.resolvedAction === "approved" ? "text-good" : "text-base-400"}`}>
                  {entry.resolvedAction === "approved" ? "✓ Confirmed and executed" : "✕ Cancelled"}
                </p>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && <p className="text-bad text-xs px-4 pb-2">{error}</p>}

      <div className={`border-t border-base-800 ${compact ? "p-3" : "p-8 pt-4"}`}>
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Ask your AI employee..."
            disabled={loading}
            className="flex-1 rounded-lg bg-base-800 border border-base-700 px-3 py-2 text-sm text-base-100 placeholder:text-base-400 focus:outline-none focus:ring-2 focus:ring-gold"
          />
          <button
            onClick={sendMessage}
            disabled={loading}
            className="rounded-lg bg-gold text-base-950 font-medium hover:brightness-95 disabled:opacity-60 px-4 py-2 text-sm transition"
          >
            {loading ? "..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}
