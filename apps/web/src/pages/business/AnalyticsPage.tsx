import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useBusiness } from "../../context/BusinessContext";
import { analyticsApi } from "../../services/analytics.service";

const RANGES = [
  { value: "7d" as const, label: "7 days" },
  { value: "30d" as const, label: "30 days" },
  { value: "90d" as const, label: "90 days" },
];

function KpiCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-base-700 bg-base-800 p-4">
      <div className="text-xs text-base-400">{label}</div>
      <div className="text-xl font-semibold mt-1">{value}</div>
      {sub && <div className="text-xs text-base-400 mt-1">{sub}</div>}
    </div>
  );
}

export function AnalyticsPage() {
  const { businessSlug } = useParams();
  const navigate = useNavigate();
  const { activeMembership } = useBusiness();
  const businessId = activeMembership?.businessId;
  const [range, setRange] = useState<"7d" | "30d" | "90d">("7d");

  const { data, isLoading } = useQuery({
    queryKey: ["analytics", businessId, range],
    queryFn: () => analyticsApi.get(businessId!, range),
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
          <h1 className="text-xl font-semibold">Analytics</h1>
        </div>
        <div className="flex gap-2">
          {RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => setRange(r.value)}
              className={`text-xs px-3 py-1.5 rounded-full border ${
                range === r.value ? "border-gold text-gold-400" : "border-base-700 text-base-300"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading || !data ? (
        <p className="text-base-400 text-sm">Loading analytics...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <KpiCard
              label="Revenue"
              value={`Rs ${data.kpis.totalRevenue.toLocaleString()}`}
              sub={
                data.kpis.revenueGrowthPct !== null
                  ? `${data.kpis.revenueGrowthPct >= 0 ? "+" : ""}${data.kpis.revenueGrowthPct.toFixed(1)}% vs prior period`
                  : "No prior data yet"
              }
            />
            <KpiCard label="Orders" value={String(data.kpis.totalOrders)} />
            <KpiCard label="Avg order value" value={`Rs ${data.kpis.avgOrderValue.toFixed(0)}`} />
            <KpiCard label="Returning customers" value={`${(data.kpis.returningCustomerRate * 100).toFixed(0)}%`} />
          </div>

          <div className="rounded-xl border border-base-700 bg-base-800 p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                <XAxis dataKey="date" stroke="#737373" fontSize={11} tickFormatter={(d) => d.slice(5)} />
                <YAxis stroke="#737373" fontSize={11} />
                <Tooltip
                  contentStyle={{ background: "#171717", border: "1px solid #333", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "#a3a3a3" }}
                />
                <Line type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
