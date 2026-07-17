import { createContext, useContext, ReactNode } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";

type Role = "OWNER" | "MANAGER" | "EMPLOYEE";

interface Membership {
  businessId: string;
  role: Role;
  business: { id: string; name: string; slug: string };
}

interface BusinessContextValue {
  memberships: Membership[];
  activeMembership: Membership | undefined;
  isLoading: boolean;
}

const BusinessContext = createContext<BusinessContextValue | undefined>(undefined);

// The active business is derived from the :businessSlug route param, not
// component state — so switching businesses is just navigation and the
// URL is always the source of truth (shareable links, no stale state on reload).
export function BusinessProvider({ children }: { children: ReactNode }) {
  const { businessSlug } = useParams();

  const { data, isLoading } = useQuery({
    queryKey: ["memberships"],
    queryFn: async () => {
      const res = await api.get("/businesses");
      return res.data.memberships as Membership[];
    },
  });

  const memberships = data ?? [];
  const activeMembership = memberships.find((m) => m.business.slug === businessSlug);

  return (
    <BusinessContext.Provider value={{ memberships, activeMembership, isLoading }}>
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error("useBusiness must be used within BusinessProvider");
  return ctx;
}
