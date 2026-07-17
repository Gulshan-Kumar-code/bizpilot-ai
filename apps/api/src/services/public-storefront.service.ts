import { prisma } from "../lib/prisma";
import { productRepository } from "../repositories/product.repository";
import { categoryRepository } from "../repositories/category.repository";
import { customerRepository } from "../repositories/customer.repository";
import { businessProfileRepository } from "../repositories/business-profile.repository";
import { orderService } from "./order.service";
import { NotFoundError } from "../utils/errors";
import type { z } from "zod";
import type { publicOrderSchema } from "../validators/public.validator";

export const publicStorefrontService = {
  async getStorefront(businessId: string) {
    const business = await prisma.business.findUnique({ where: { id: businessId } });
    if (!business) throw new NotFoundError("Store not found");
    const profile = await businessProfileRepository.findByBusinessId(businessId);

    return {
      name: business.name,
      slug: business.slug,
      logoUrl: profile?.logoUrl ?? null,
      currency: profile?.currency ?? "PKR",
      addressLine: profile?.addressLine ?? null,
      phone: profile?.phone ?? null,
    };
  },

  listCategories(businessId: string) {
    return categoryRepository.listForBusiness(businessId);
  },

  listProducts(businessId: string, query: { search?: string; categoryId?: string; cursor?: string; limit: number }) {
    return productRepository.listPublicScoped(businessId, query);
  },

  async getProduct(businessId: string, productId: string) {
    const product = await productRepository.findPublicByIdScoped(productId, businessId);
    if (!product) throw new NotFoundError("Product not found");
    return product;
  },

  // Reuses the exact same transaction-safe order.service.create() that the
  // authenticated dashboard uses — same atomic stock deduction, same
  // tax/delivery calculation, same InventoryLog audit trail. A storefront
  // order is not a second, less-safe code path.
  async createOrder(businessId: string, input: z.infer<typeof publicOrderSchema>) {
    const customer = await customerRepository.findOrCreateByPhone(businessId, {
      name: input.customer.name,
      phone: input.customer.phone,
      email: input.customer.email || undefined,
      address: input.customer.address,
    });

    return orderService.create(businessId, {
      customerId: customer.id,
      items: input.items,
      discount: 0,
    });
  },
};
