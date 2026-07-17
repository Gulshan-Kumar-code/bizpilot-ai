import { api } from "./api";

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string | null;
  categoryId?: string | null;
  category?: Category | null;
  sku?: string | null;
  barcode?: string | null;
  price: string;
  discountPct: string;
  stock: number;
  minStock: number;
  tags: string[];
  images: string[];
  isActive: boolean;
  createdAt: string;
}

export interface ProductListResult {
  items: Product[];
  nextCursor: string | null;
}

export interface ProductListParams {
  search?: string;
  categoryId?: string;
  inStock?: boolean;
  cursor?: string;
  limit?: number;
}

export interface BusinessProfile {
  businessId: string;
  logoUrl: string | null;
  phone: string | null;
  email: string | null;
  addressLine: string | null;
  country: string | null;
  timezone: string;
  currency: string;
  taxRatePercent: string | number;
  deliveryCharge: string | number;
  workingHours: Record<string, { open: string; close: string; closed?: boolean }> | null;
}

export const productApi = {
  list: (businessId: string, params: ProductListParams) =>
    api
      .get(`/businesses/${businessId}/products`, { params })
      .then((res) => res.data as ProductListResult),

  getOne: (businessId: string, productId: string) =>
    api.get(`/businesses/${businessId}/products/${productId}`).then((res) => res.data.product as Product),

  create: (businessId: string, data: Partial<Product>) =>
    api.post(`/businesses/${businessId}/products`, data).then((res) => res.data.product as Product),

  update: (businessId: string, productId: string, data: Partial<Product>) =>
    api.put(`/businesses/${businessId}/products/${productId}`, data).then((res) => res.data.product as Product),

  remove: (businessId: string, productId: string) => api.delete(`/businesses/${businessId}/products/${productId}`),

  getUploadSignature: (businessId: string, productId: string) =>
    api
      .post(`/businesses/${businessId}/products/${productId}/upload-signature`)
      .then((res) => res.data as { timestamp: number; folder: string; signature: string; apiKey: string; cloudName: string }),

  importCsv: (businessId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post(`/businesses/${businessId}/products/import`, form, { headers: { "Content-Type": "multipart/form-data" } })
      .then((res) => res.data as { created: number; skipped: { row: number; reason: string }[] });
  },
};

export const categoryApi = {
  list: (businessId: string) =>
    api.get(`/businesses/${businessId}/categories`).then((res) => res.data.categories as Category[]),

  create: (businessId: string, name: string) =>
    api.post(`/businesses/${businessId}/categories`, { name }).then((res) => res.data.category as Category),

  remove: (businessId: string, categoryId: string) =>
    api.delete(`/businesses/${businessId}/categories/${categoryId}`),
};

export const businessProfileApi = {
  get: (businessId: string) =>
    api.get(`/businesses/${businessId}/profile`).then((res) => res.data.profile as BusinessProfile),

  update: (businessId: string, data: Partial<BusinessProfile>) =>
    api.put(`/businesses/${businessId}/profile`, data).then((res) => res.data.profile as BusinessProfile),
};
