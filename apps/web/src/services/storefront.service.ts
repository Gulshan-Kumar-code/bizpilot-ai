import { api } from "./api";

export interface StorefrontInfo {
  name: string;
  slug: string;
  logoUrl: string | null;
  currency: string;
  addressLine: string | null;
  phone: string | null;
}

export interface StorefrontProduct {
  id: string;
  name: string;
  description?: string | null;
  price: string;
  discountPct: string;
  stock: number;
  images: string[];
  category?: { id: string; name: string } | null;
}

export const storefrontApi = {
  getStorefront: (slug: string) => api.get(`/public/${slug}`).then((res) => res.data.storefront as StorefrontInfo),

  listCategories: (slug: string) =>
    api.get(`/public/${slug}/categories`).then((res) => res.data.categories as { id: string; name: string }[]),

  listProducts: (slug: string, params: { search?: string; categoryId?: string; cursor?: string }) =>
    api
      .get(`/public/${slug}/products`, { params })
      .then((res) => res.data as { items: StorefrontProduct[]; nextCursor: string | null }),

  createOrder: (
    slug: string,
    data: {
      customer: { name: string; phone: string; email?: string; address?: string };
      items: { productId: string; quantity: number }[];
    }
  ) =>
    api
      .post(`/public/${slug}/orders`, data)
      .then((res) => res.data.order as { id: string; total: string; status: string }),
};
