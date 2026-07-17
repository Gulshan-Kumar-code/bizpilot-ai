import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useBusiness } from "../../context/BusinessContext";
import { activityLogApi } from "../../services/team.service";

const ACTION_LABELS: Record<string, string> = {
  ORDER_CREATED: "Order created",
  ORDER_STATUS_CHANGED: "Order status changed",
  INVITATION_SENT: "Invitation sent",
  INVITATION_ACCEPTED: "Invitation accepted",
};

export function ActivityLogPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;

  const { data: logs, isLoading } = useQuery({
    queryKey: ["activityLogs", businessId],
    queryFn: () => activityLogApi.list(businessId!),
    enabled: !!businessId,
  });

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <button onClick={() => navigate(`/b/${businessSlug}`)} className="text-xs text-base-400 hover:text-base-200 mb-4">
        ← Workspace
      </button>
      <h1 className="text-xl font-semibold mb-6">Activity log</h1>

      {isLoading ? (
        <p className="text-base-400 text-sm">Loading...</p>
      ) : !logs || logs.length === 0 ? (
        <p className="text-base-400 text-sm">No activity recorded yet.</p>
      ) : (
        <div className="rounded-xl border border-base-700 divide-y divide-base-700 max-w-2xl">
          {logs.map((log) => (
            <div key={log.id} className="flex justify-between px-4 py-3 text-sm">
              <div>
                <div>{ACTION_LABELS[log.action] ?? log.action}</div>
                <div className="text-xs text-base-400">{log.user ? log.user.name : "System"}</div>
              </div>
              <span className="text-xs text-base-400">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
