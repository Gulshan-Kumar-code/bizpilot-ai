import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useBusiness } from "../../context/BusinessContext";
import { orderApi, OrderStatus } from "../../services/order.service";

const STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "RETURNED", "CANCELLED"];

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: "bg-base-600 text-base-100",
  CONFIRMED: "bg-blue-900 text-blue-200",
  PACKED: "bg-gold-700/40 text-gold-400",
  SHIPPED: "bg-purple-900 text-purple-200",
  DELIVERED: "bg-emerald-900 text-emerald-200",
  RETURNED: "bg-amber-900 text-amber-200",
  CANCELLED: "bg-red-900 text-red-200",
};

export function OrdersPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;
  const [status, setStatus] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["orders", businessId, status],
    queryFn: () => orderApi.list(businessId!, { status: status || undefined }),
    enabled: !!businessId,
  });

  if (!businessId) return null;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button onClick={() => navigate(`/b/${businessSlug}`)} className="text-xs text-base-400 hover:text-base-200 mb-1">
            ← Workspace
          </button>
          <h1 className="text-xl font-semibold">Orders</h1>
        </div>
        <button
          onClick={() => navigate(`/b/${businessSlug}/orders/new`)}
          className="rounded-lg bg-gold-600 hover:bg-gold px-4 py-2 text-sm font-medium transition-colors"
        >
          + New order
        </button>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        <button
          onClick={() => setStatus("")}
          className={`text-xs px-3 py-1.5 rounded-full border ${
            status === "" ? "border-gold text-gold-400" : "border-base-700 text-base-300"
          }`}
        >
          All
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`text-xs px-3 py-1.5 rounded-full border ${
              status === s ? "border-gold text-gold-400" : "border-base-700 text-base-300"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-base-400 text-sm">Loading orders...</p>
      ) : !data || data.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-base-700 p-10 text-center text-base-300">
          No orders yet.
        </div>
      ) : (
        <div className="rounded-xl border border-base-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-base-800 text-base-300 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-2">Customer</th>
                <th className="text-left px-4 py-2">Items</th>
                <th className="text-left px-4 py-2">Total</th>
                <th className="text-left px-4 py-2">Status</th>
                <th className="text-left px-4 py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => navigate(`/b/${businessSlug}/orders/${order.id}`)}
                  className="border-t border-base-700 hover:bg-base-800/50 cursor-pointer"
                >
                  <td className="px-4 py-2">{order.customer.name}</td>
                  <td className="px-4 py-2 text-base-300">{order.items.length} item(s)</td>
                  <td className="px-4 py-2">Rs {Number(order.total).toLocaleString()}</td>
                  <td className="px-4 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[order.status]}`}>{order.status}</span>
                  </td>
                  <td className="px-4 py-2 text-base-400">{new Date(order.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
