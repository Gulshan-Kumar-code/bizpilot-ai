import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { useBusiness } from "../../context/BusinessContext";
import { analyticsApi } from "../../services/analytics.service";
import { orderApi } from "../../services/order.service";
import { inventoryApi } from "../../services/inventory.service";

function KpiCard({ label, value, sub, trend }: { label: string; value: string; sub?: string; trend?: number | null }) {
  return (
    <div className="rounded-2xl border border-base-700 bg-base-800/40 p-5">
      <div className="text-xs text-base-400">{label}</div>
      <div className="text-2xl font-display font-semibold text-base-100 mt-1 tabular">{value}</div>
      {sub && (
        <div className={`text-xs mt-1.5 flex items-center gap-1 ${trend && trend < 0 ? "text-bad" : "text-good"}`}>
          {trend != null && (trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />)}
          {sub}
        </div>
      )}
    </div>
  );
}

export function DashboardPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;

  const { data: analytics } = useQuery({
    queryKey: ["analytics", businessId, "7d"],
    queryFn: () => analyticsApi.get(businessId!, "7d"),
    enabled: !!businessId,
  });

  const { data: recentOrders } = useQuery({
    queryKey: ["orders", businessId, "recent"],
    queryFn: () => orderApi.list(businessId!, {}),
    enabled: !!businessId,
  });

  const { data: lowStock } = useQuery({
    queryKey: ["lowStock", businessId],
    queryFn: () => inventoryApi.lowStock(businessId!),
    enabled: !!businessId,
  });

  if (!businessId) return null;

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-2xl font-display font-semibold text-base-100">Dashboard</h1>
          <p className="text-sm text-base-400 mt-1">Here's what's happening this week.</p>
        </div>
        <button
          onClick={() => navigate(`/b/${businessSlug}/orders/new`)}
          className="flex items-center gap-1.5 rounded-lg bg-gold text-base-950 font-medium hover:brightness-95 px-4 py-2 text-sm transition"
        >
          <Plus size={16} /> New order
        </button>
      </div>

      <a
        href={`/store/${businessSlug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-xs text-gold-400 hover:brightness-110 mb-8 -mt-4"
      >
        View your public storefront →
      </a>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          label="Revenue (7d)"
          value={analytics ? `Rs ${analytics.kpis.totalRevenue.toLocaleString()}` : "—"}
          sub={
            analytics?.kpis.revenueGrowthPct != null
              ? `${analytics.kpis.revenueGrowthPct >= 0 ? "+" : ""}${analytics.kpis.revenueGrowthPct.toFixed(1)}% vs last week`
              : undefined
          }
          trend={analytics?.kpis.revenueGrowthPct ?? undefined}
        />
        <KpiCard label="Orders (7d)" value={analytics ? String(analytics.kpis.totalOrders) : "—"} />
        <KpiCard label="Avg order value" value={analytics ? `Rs ${analytics.kpis.avgOrderValue.toFixed(0)}` : "—"} />
        <KpiCard
          label="Returning customers"
          value={analytics ? `${(analytics.kpis.returningCustomerRate * 100).toFixed(0)}%` : "—"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-sm font-medium text-base-200">Recent orders</h2>
            <button onClick={() => navigate(`/b/${businessSlug}/orders`)} className="text-xs text-gold-400 hover:brightness-110">
              View all
            </button>
          </div>
          {!recentOrders || recentOrders.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-base-700 p-8 text-center text-sm text-base-400">
              No orders yet — create your first one.
            </div>
          ) : (
            <div className="rounded-xl border border-base-700 divide-y divide-base-700 overflow-hidden">
              {recentOrders.items.slice(0, 5).map((order) => (
                <button
                  key={order.id}
                  onClick={() => navigate(`/b/${businessSlug}/orders/${order.id}`)}
                  className="w-full flex justify-between items-center px-4 py-3 text-sm hover:bg-base-800/50 transition-colors text-left"
                >
                  <div>
                    <div className="text-base-100">{order.customer.name}</div>
                    <div className="text-xs text-base-500">{order.items.length} item(s)</div>
                  </div>
                  <div className="text-right">
                    <div className="tabular text-base-100">Rs {Number(order.total).toLocaleString()}</div>
                    <div className="text-xs text-base-500">{order.status}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-sm font-medium text-base-200">Low stock</h2>
            <button onClick={() => navigate(`/b/${businessSlug}/inventory`)} className="text-xs text-gold-400 hover:brightness-110">
              View all
            </button>
          </div>
          {!lowStock || lowStock.length === 0 ? (
            <div className="rounded-xl border border-dashed border-base-700 p-8 text-center text-sm text-base-400">
              Nothing is low on stock right now.
            </div>
          ) : (
            <div className="rounded-xl border border-bad/30 bg-bad-muted/40 divide-y divide-bad/20 overflow-hidden">
              {lowStock.slice(0, 5).map((p) => (
                <div key={p.id} className="flex justify-between px-4 py-3 text-sm">
                  <span className="text-base-100">{p.name}</span>
                  <span className="text-bad tabular">
                    {p.stock} left (min {p.minStock})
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
