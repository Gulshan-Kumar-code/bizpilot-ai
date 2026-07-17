import { categoryRepository } from "../repositories/category.repository";
import { ConflictError, NotFoundError } from "../utils/errors";
import { prisma } from "../lib/prisma";

export const categoryService = {
  async create(businessId: string, name: string) {
    const existing = await prisma.category.findUnique({ where: { businessId_name: { businessId, name } } });
    if (existing) throw new ConflictError(`A category named "${name}" already exists`);
    return categoryRepository.create(businessId, name);
  },

  list(businessId: string) {
    return categoryRepository.listForBusiness(businessId);
  },

  async delete(id: string, businessId: string) {
    const result = await categoryRepository.delete(id, businessId);
    if (result.count === 0) throw new NotFoundError("Category not found");
  },
};
