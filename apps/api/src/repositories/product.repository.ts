import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { ProductQuery } from "../validators/product.validator";

type Db = PrismaClient | Prisma.TransactionClient;

export const productRepository = {
  create(businessId: string, data: Omit<Prisma.ProductUncheckedCreateInput, "businessId">) {
    return prisma.product.create({ data: { ...data, businessId } });
  },

  findByIdScoped(id: string, businessId: string, db: Db = prisma) {
    return db.product.findFirst({
      where: { id, businessId },
      include: { category: true },
    });
  },

  updateScoped(id: string, businessId: string, data: Prisma.ProductUncheckedUpdateInput) {
    // updateMany + businessId in the WHERE clause is the tenant-safety net:
    // even if a route guard had a bug, this query physically cannot touch
    // another business's row.
    return prisma.product.updateMany({ where: { id, businessId }, data });
  },

  deleteScoped(id: string, businessId: string) {
    return prisma.product.deleteMany({ where: { id, businessId } });
  },

  // Atomic, race-safe stock deduction: the WHERE clause requires
  // stock >= quantity, so this UPDATE only succeeds if there's enough stock
  // left AT THE MOMENT THE ROW IS ACTUALLY LOCKED — two concurrent orders
  // for the last unit cannot both succeed, because Postgres serializes
  // writes to the same row and the second UPDATE re-evaluates the WHERE
  // clause against the already-decremented value.
  async decrementStockIfAvailable(productId: string, businessId: string, quantity: number, db: Db = prisma) {
    const result = await db.product.updateMany({
      where: { id: productId, businessId, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    });
    return result.count > 0;
  },

  incrementStock(productId: string, businessId: string, quantity: number, db: Db = prisma) {
    return db.product.updateMany({
      where: { id: productId, businessId },
      data: { stock: { increment: quantity } },
    });
  },

  // Cursor-based pagination on (createdAt desc, id) — stable under inserts,
  // unlike offset/limit which shifts pages when rows are added concurrently.
  async listScoped(businessId: string, query: ProductQuery) {
    const where: Prisma.ProductWhereInput = {
      businessId,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.inStock ? { stock: { gt: 0 } } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { sku: { contains: query.search, mode: "insensitive" } },
              { barcode: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const items = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: query.limit + 1, // fetch one extra to know if there's a next page
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = items.length > query.limit;
    const page = hasMore ? items.slice(0, query.limit) : items;

    return {
      items: page,
      nextCursor: hasMore ? page[page.length - 1].id : null,
    };
  },

  findSkuConflict(businessId: string, sku: string, excludeId?: string) {
    return prisma.product.findFirst({
      where: { businessId, sku, ...(excludeId ? { id: { not: excludeId } } : {}) },
    });
  },

  // Storefront visitors should only ever see active products — draft/hidden
  // products never appear here regardless of what query params are passed.
  async listPublicScoped(
    businessId: string,
    query: { search?: string; categoryId?: string; cursor?: string; limit: number }
  ) {
    const where: Prisma.ProductWhereInput = {
      businessId,
      isActive: true,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.search ? { name: { contains: query.search, mode: "insensitive" } } : {}),
    };

    const items = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = items.length > query.limit;
    const page = hasMore ? items.slice(0, query.limit) : items;
    return { items: page, nextCursor: hasMore ? page[page.length - 1].id : null };
  },

  findPublicByIdScoped(id: string, businessId: string) {
    return prisma.product.findFirst({ where: { id, businessId, isActive: true }, include: { category: true } });
  },
};
