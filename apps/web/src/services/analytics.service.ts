import { api } from "./api";

export interface AnalyticsDay {
  date: string;
  revenue: number;
  orderCount: number;
  newCustomerCount: number;
  avgOrderValue: number;
}

export interface AnalyticsDashboard {
  range: string;
  series: AnalyticsDay[];
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    avgOrderValue: number;
    newCustomers: number;
    revenueGrowthPct: number | null;
    returningCustomerRate: number;
  };
}

export const analyticsApi = {
  get: (businessId: string, range: "7d" | "30d" | "90d") =>
    api.get(`/businesses/${businessId}/analytics`, { params: { range } }).then((res) => res.data as AnalyticsDashboard),
};
