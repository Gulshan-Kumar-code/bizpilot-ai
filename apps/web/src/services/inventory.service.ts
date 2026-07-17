import { api } from "./api";

export interface InventoryLogEntry {
  id: string;
  productId: string;
  change: number;
  reason: string;
  orderId?: string | null;
  note?: string | null;
  createdAt: string;
  product?: { name: string };
}

export interface LowStockProduct {
  id: string;
  name: string;
  stock: number;
  minStock: number;
}

export const inventoryApi = {
  listLogs: (businessId: string, productId?: string) =>
    api
      .get(`/businesses/${businessId}/inventory/logs`, { params: { productId } })
      .then((res) => res.data.logs as InventoryLogEntry[]),

  lowStock: (businessId: string) =>
    api.get(`/businesses/${businessId}/inventory/low-stock`).then((res) => res.data.products as LowStockProduct[]),

  adjust: (businessId: string, productId: string, change: number, note?: string) =>
    api.post(`/businesses/${businessId}/inventory/adjust`, { productId, change, note }),
};

export const invoiceApi = {
  generateForOrder: (businessId: string, orderId: string) =>
    api.post(`/businesses/${businessId}/orders/${orderId}/invoice`).then((res) => res.data.invoice as { id: string; invoiceNo: string }),

  // The download route requires the Bearer access token, so a plain <a href>
  // won't authenticate — fetch it as a blob through the axios instance
  // (which attaches the token) and trigger the save via an object URL instead.
  async download(businessId: string, invoiceId: string, invoiceNo: string) {
    const res = await api.get(`/businesses/${businessId}/invoices/${invoiceId}/download`, { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoiceNo}.pdf`;
    link.click();
    window.URL.revokeObjectURL(url);
  },
};
