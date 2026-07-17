import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../lib/prisma";

type Db = PrismaClient | Prisma.TransactionClient;

export const inventoryLogRepository = {
  record(
    db: Db,
    data: { businessId: string; productId: string; change: number; reason: string; orderId?: string; note?: string }
  ) {
    return db.inventoryLog.create({ data });
  },

  listForProduct(businessId: string, productId: string) {
    return prisma.inventoryLog.findMany({
      where: { businessId, productId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },

  listRecent(businessId: string) {
    return prisma.inventoryLog.findMany({
      where: { businessId },
      include: { product: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  },

  lowStock(businessId: string) {
    // Products where stock has fallen to/below their own minStock threshold.
    // Prisma can't compare two columns directly in `where`, so this uses
    // a raw query scoped tightly to businessId with parameterized input.
    return prisma.$queryRaw<
      { id: string; name: string; stock: number; minStock: number }[]
    >`SELECT id, name, stock, "minStock" FROM "Product"
      WHERE "businessId" = ${businessId} AND stock <= "minStock" AND "isActive" = true
      ORDER BY stock ASC`;
  },
};
