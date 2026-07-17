import { prisma } from "../lib/prisma";

export const categoryRepository = {
  create(businessId: string, name: string) {
    return prisma.category.create({ data: { businessId, name } });
  },

  listForBusiness(businessId: string) {
    return prisma.category.findMany({
      where: { businessId },
      orderBy: { name: "asc" },
    });
  },

  findByIdScoped(id: string, businessId: string) {
    return prisma.category.findFirst({ where: { id, businessId } });
  },

  delete(id: string, businessId: string) {
    // deleteMany (not delete) so this is a no-op if the category belongs to
    // a different business, rather than throwing — the controller checks
    // the result count to distinguish "not found" from "deleted".
    return prisma.category.deleteMany({ where: { id, businessId } });
  },
};
