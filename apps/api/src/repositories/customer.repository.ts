import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const customerRepository = {
  create(businessId: string, data: Omit<Prisma.CustomerUncheckedCreateInput, "businessId">) {
    return prisma.customer.create({ data: { ...data, businessId } });
  },

  findByIdScoped(id: string, businessId: string) {
    return prisma.customer.findFirst({
      where: { id, businessId },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: { id: true, status: true, total: true, createdAt: true },
        },
      },
    });
  },

  updateScoped(id: string, businessId: string, data: Prisma.CustomerUncheckedUpdateInput) {
    return prisma.customer.updateMany({ where: { id, businessId }, data });
  },

  listScoped(businessId: string, search?: string) {
    return prisma.customer.findMany({
      where: {
        businessId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },

  // Used by the public storefront checkout: a returning customer (matched
  // by phone within this business) reuses their existing record instead of
  // creating a duplicate every time they order.
  async findOrCreateByPhone(businessId: string, data: { name: string; phone: string; email?: string; address?: string }) {
    const existing = await prisma.customer.findFirst({ where: { businessId, phone: data.phone } });
    if (existing) return existing;
    return prisma.customer.create({ data: { ...data, businessId } });
  },
};
