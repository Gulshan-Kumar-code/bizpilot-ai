import { useNavigate, useParams } from "react-router-dom";
import { useBusiness } from "../../context/BusinessContext";
import { ChatPanel } from "../../components/ChatPanel";

export function ChatPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;

  if (!businessId) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      <div className="px-8 pt-6 pb-2">
        <button onClick={() => navigate(`/b/${businessSlug}`)} className="text-xs text-base-400 hover:text-base-200 mb-2">
          ← Dashboard
        </button>
        <h1 className="text-xl font-display font-semibold text-base-100">AI Employee</h1>
        <p className="text-sm text-base-400 mt-1">
          Ask about products, customers, orders, or analytics. Actions like creating an order need your confirmation.
        </p>
      </div>
      <div className="flex-1 min-h-0">
        <ChatPanel businessId={businessId} />
      </div>
    </div>
  );
}
