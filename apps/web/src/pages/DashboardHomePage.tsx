import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { CreateBusinessModal } from "../components/CreateBusinessModal";

interface Membership {
  businessId: string;
  role: string;
  business: { id: string; name: string; slug: string };
}

export function DashboardHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);

  const { data: memberships, isLoading } = useQuery({
    queryKey: ["memberships"],
    queryFn: async () => (await api.get("/businesses")).data.memberships as Membership[],
  });

  return (
    <div className="min-h-screen bg-base-900 text-base-100 p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-xl font-semibold">Welcome, {user?.name}</h1>
        <button onClick={() => logout()} className="text-sm text-base-300 hover:text-base-100">
          Log out
        </button>
      </div>

      {isLoading ? (
        <p className="text-base-400 text-sm">Loading your businesses...</p>
      ) : memberships && memberships.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {memberships.map((m) => (
            <button
              key={m.businessId}
              onClick={() => navigate(`/b/${m.business.slug}`)}
              className="text-left rounded-xl border border-base-700 bg-base-800 p-5 hover:border-gold-600 transition-colors"
            >
              <div className="font-medium">{m.business.name}</div>
              <div className="text-xs text-base-400 mt-1">{m.role}</div>
            </button>
          ))}
          <button
            onClick={() => setShowCreate(true)}
            className="rounded-xl border border-dashed border-base-600 p-5 text-base-300 hover:border-gold-600 hover:text-gold-400 transition-colors"
          >
            + Create another business
          </button>
        </div>
      ) : (
        <div className="max-w-md">
          <p className="text-base-300 mb-4">
            You don't have a business workspace yet. Create one to get started.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="rounded-lg bg-gold-600 hover:bg-gold px-4 py-2 text-sm font-medium transition-colors"
          >
            Create your business
          </button>
        </div>
      )}

      {showCreate && <CreateBusinessModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
