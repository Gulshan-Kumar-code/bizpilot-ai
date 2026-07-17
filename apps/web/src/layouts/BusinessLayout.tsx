import { NavLink, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Users,
  ShoppingCart,
  Boxes,
  BarChart3,
  FileText,
  UsersRound,
  History,
  Settings,
  LogOut,
} from "lucide-react";
import { useBusiness } from "../context/BusinessContext";
import { useAuth } from "../context/AuthContext";
import { NotificationBell } from "../components/NotificationBell";
import { FloatingAiLauncher } from "../components/FloatingAiLauncher";

const NAV_ITEMS = [
  { to: "", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "products", label: "Products", icon: Package },
  { to: "customers", label: "Customers", icon: Users },
  { to: "orders", label: "Orders", icon: ShoppingCart },
  { to: "inventory", label: "Inventory", icon: Boxes },
  { to: "analytics", label: "Analytics", icon: BarChart3 },
  { to: "documents", label: "Knowledge base", icon: FileText },
  { to: "team", label: "Team", icon: UsersRound },
  { to: "activity", label: "Activity log", icon: History },
  { to: "settings", label: "Settings", icon: Settings },
];

export function BusinessLayout() {
  const { businessSlug } = useParams();
  const { activeMembership, isLoading } = useBusiness();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isChatPage = location.pathname.endsWith("/chat");

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-900 text-base-400 text-sm">
        Loading workspace...
      </div>
    );
  }

  if (!activeMembership) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-900 text-base-300 text-sm">
        You don't have access to this business, or it doesn't exist.
        <button onClick={() => navigate("/")} className="ml-2 text-gold hover:brightness-110">
          Go back
        </button>
      </div>
    );
  }

  const { business, role } = activeMembership;

  return (
    <div className="min-h-screen bg-base-900 text-base-100 flex">
      <aside className="w-60 shrink-0 border-r border-base-800 bg-base-950/40 flex flex-col">
        <div className="px-5 py-5 border-b border-base-800">
          <button onClick={() => navigate("/")} className="text-xs text-base-400 hover:text-base-200 mb-2 block">
            ← All businesses
          </button>
          <div className="font-display font-semibold text-base-100 truncate">{business.name}</div>
          <div className="text-xs text-base-500 mt-0.5">{role}</div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={`/b/${businessSlug}${to ? `/${to}` : ""}`}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? "bg-gold/15 text-gold-400 font-medium"
                    : "text-base-300 hover:bg-base-800 hover:text-base-100"
                }`
              }
            >
              <Icon size={16} strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-base-800">
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-base-400 hover:bg-base-800 hover:text-base-100 transition-colors"
          >
            <LogOut size={16} />
            Log out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 shrink-0 border-b border-base-800 flex items-center justify-end gap-3 px-6">
          <NotificationBell businessId={business.id} />
          <div className="text-sm text-base-300">{user?.name}</div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {!isChatPage && <FloatingAiLauncher businessId={business.id} />}
    </div>
  );
}
