import { productRepository } from "../repositories/product.repository";
import { ConflictError, NotFoundError } from "../utils/errors";
import type { CreateProductInput, UpdateProductInput, ProductQuery } from "../validators/product.validator";

export const productService = {
  async create(businessId: string, input: CreateProductInput) {
    if (input.sku) {
      const conflict = await productRepository.findSkuConflict(businessId, input.sku);
      if (conflict) throw new ConflictError(`SKU "${input.sku}" is already in use in this business`);
    }
    return productRepository.create(businessId, input);
  },

  async getOne(id: string, businessId: string) {
    const product = await productRepository.findByIdScoped(id, businessId);
    if (!product) throw new NotFoundError("Product not found");
    return product;
  },

  async update(id: string, businessId: string, input: UpdateProductInput) {
    // Confirm the product exists AND belongs to this business before touching it.
    const existing = await productRepository.findByIdScoped(id, businessId);
    if (!existing) throw new NotFoundError("Product not found");

    if (input.sku) {
      const conflict = await productRepository.findSkuConflict(businessId, input.sku, id);
      if (conflict) throw new ConflictError(`SKU "${input.sku}" is already in use in this business`);
    }

    await productRepository.updateScoped(id, businessId, input);
    return productRepository.findByIdScoped(id, businessId);
  },

  async delete(id: string, businessId: string) {
    const result = await productRepository.deleteScoped(id, businessId);
    if (result.count === 0) throw new NotFoundError("Product not found");
  },

  list(businessId: string, query: ProductQuery) {
    return productRepository.listScoped(businessId, query);
  },
};
