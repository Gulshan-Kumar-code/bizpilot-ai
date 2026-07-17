// Shared between apps/api and apps/web so the two never drift out of sync.
// Phase 2+ will add Product, Order, Inventory, Invoice types here.

export type Role = "OWNER" | "MANAGER" | "EMPLOYEE";

export interface UserDTO {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  isVerified: boolean;
}

export interface BusinessDTO {
  id: string;
  name: string;
  slug: string;
}

export interface MembershipDTO {
  businessId: string;
  role: Role;
  business: BusinessDTO;
}
