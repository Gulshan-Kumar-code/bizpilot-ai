import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useBusiness } from "../../context/BusinessContext";
import { inventoryApi } from "../../services/inventory.service";

export function InventoryPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;

  const { data: lowStock, isLoading: lowStockLoading } = useQuery({
    queryKey: ["lowStock", businessId],
    queryFn: () => inventoryApi.lowStock(businessId!),
    enabled: !!businessId,
  });

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ["inventoryLogs", businessId],
    queryFn: () => inventoryApi.listLogs(businessId!),
    enabled: !!businessId,
  });

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <button onClick={() => navigate(`/b/${businessSlug}`)} className="text-xs text-base-400 hover:text-base-200 mb-4">
        ← Workspace
      </button>
      <h1 className="text-xl font-semibold mb-6">Inventory</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h2 className="text-sm font-medium text-base-200 mb-3">Low stock alerts</h2>
          {lowStockLoading ? (
            <p className="text-base-400 text-sm">Loading...</p>
          ) : !lowStock || lowStock.length === 0 ? (
            <p className="text-base-400 text-sm">Nothing is low on stock right now.</p>
          ) : (
            <div className="rounded-xl border border-amber-900/50 bg-amber-950/20 divide-y divide-amber-900/30">
              {lowStock.map((p) => (
                <div key={p.id} className="flex justify-between px-4 py-3 text-sm">
                  <span>{p.name}</span>
                  <span className="text-amber-300">
                    {p.stock} left (min {p.minStock})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-sm font-medium text-base-200 mb-3">Recent stock movements</h2>
          {logsLoading ? (
            <p className="text-base-400 text-sm">Loading...</p>
          ) : !logs || logs.length === 0 ? (
            <p className="text-base-400 text-sm">No stock movements yet.</p>
          ) : (
            <div className="rounded-xl border border-base-700 divide-y divide-base-700 max-h-96 overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className="flex justify-between px-4 py-3 text-sm">
                  <div>
                    <div>{log.product?.name ?? log.productId}</div>
                    <div className="text-xs text-base-400">{log.reason}</div>
                  </div>
                  <span className={log.change < 0 ? "text-red-400" : "text-emerald-400"}>
                    {log.change > 0 ? `+${log.change}` : log.change}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
