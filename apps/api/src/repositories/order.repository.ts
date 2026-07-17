import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { OrderQuery } from "../validators/order.validator";

type Db = PrismaClient | Prisma.TransactionClient;

export const orderRepository = {
  create(
    db: Db,
    data: {
      businessId: string;
      customerId: string;
      subtotal: string;
      taxAmount: string;
      deliveryFee: string;
      discount: string;
      total: string;
      items: { productId: string; quantity: number; unitPrice: string }[];
    }
  ) {
    return db.order.create({
      data: {
        businessId: data.businessId,
        customerId: data.customerId,
        subtotal: data.subtotal,
        taxAmount: data.taxAmount,
        deliveryFee: data.deliveryFee,
        discount: data.discount,
        total: data.total,
        items: { create: data.items },
        timeline: { create: { status: "PENDING" } },
      },
      include: { items: { include: { product: true } }, customer: true },
    });
  },

  findByIdScoped(id: string, businessId: string) {
    return prisma.order.findFirst({
      where: { id, businessId },
      include: {
        items: { include: { product: true } },
        customer: true,
        timeline: { orderBy: { createdAt: "asc" } },
      },
    });
  },

  async listScoped(businessId: string, query: OrderQuery) {
    const where: Prisma.OrderWhereInput = {
      businessId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.customerId ? { customerId: query.customerId } : {}),
    };

    const items = await prisma.order.findMany({
      where,
      include: { customer: true, items: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = items.length > query.limit;
    const page = hasMore ? items.slice(0, query.limit) : items;

    return { items: page, nextCursor: hasMore ? page[page.length - 1].id : null };
  },
};
