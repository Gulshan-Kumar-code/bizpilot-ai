import { api } from "./api";

export interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  orders?: { id: string; status: OrderStatus; total: string; createdAt: string }[];
}

export type OrderStatus = "PENDING" | "CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED" | "RETURNED" | "CANCELLED";

export interface OrderItemView {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: string;
  product: { id: string; name: string };
}

export interface Order {
  id: string;
  status: OrderStatus;
  subtotal: string;
  taxAmount: string;
  deliveryFee: string;
  discount: string;
  total: string;
  createdAt: string;
  customer: Customer;
  items: OrderItemView[];
  timeline?: { id: string; status: OrderStatus; note?: string | null; createdAt: string }[];
}

export const customerApi = {
  list: (businessId: string, search?: string) =>
    api.get(`/businesses/${businessId}/customers`, { params: { search } }).then((res) => res.data.customers as Customer[]),

  create: (businessId: string, data: Partial<Customer>) =>
    api.post(`/businesses/${businessId}/customers`, data).then((res) => res.data.customer as Customer),

  getOne: (businessId: string, customerId: string) =>
    api.get(`/businesses/${businessId}/customers/${customerId}`).then((res) => res.data.customer as Customer),
};

export const orderApi = {
  list: (businessId: string, params: { status?: string; customerId?: string; cursor?: string }) =>
    api
      .get(`/businesses/${businessId}/orders`, { params })
      .then((res) => res.data as { items: Order[]; nextCursor: string | null }),

  getOne: (businessId: string, orderId: string) =>
    api.get(`/businesses/${businessId}/orders/${orderId}`).then((res) => res.data.order as Order),

  create: (businessId: string, data: { customerId: string; items: { productId: string; quantity: number }[]; discount?: number }) =>
    api.post(`/businesses/${businessId}/orders`, data).then((res) => res.data.order as Order),

  updateStatus: (businessId: string, orderId: string, status: OrderStatus, note?: string) =>
    api.patch(`/businesses/${businessId}/orders/${orderId}/status`, { status, note }).then((res) => res.data.order as Order),

  cancel: (businessId: string, orderId: string, note?: string) =>
    api.post(`/businesses/${businessId}/orders/${orderId}/cancel`, { note }).then((res) => res.data.order as Order),
};
