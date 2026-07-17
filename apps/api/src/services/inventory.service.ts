import { prisma } from "../lib/prisma";
import { inventoryLogRepository } from "../repositories/inventory.repository";
import { productRepository } from "../repositories/product.repository";
import { NotFoundError, ValidationError } from "../utils/errors";
import { notificationService } from "./notification.service";

export const inventoryService = {
  listLogsForProduct(businessId: string, productId: string) {
    return inventoryLogRepository.listForProduct(businessId, productId);
  },

  listRecentLogs(businessId: string) {
    return inventoryLogRepository.listRecent(businessId);
  },

  lowStock(businessId: string) {
    return inventoryLogRepository.lowStock(businessId);
  },

  // Manual stock correction (e.g. physical stock count doesn't match the
  // system, damaged goods, etc). `change` can be positive or negative;
  // the update + log write happen in one transaction so the audit trail
  // can never drift from the actual stock value.
  async adjust(businessId: string, productId: string, change: number, note?: string) {
    if (change === 0) throw new ValidationError("Adjustment must be non-zero");

    return prisma.$transaction(async (tx) => {
      const product = await productRepository.findByIdScoped(productId, businessId, tx);
      if (!product) throw new NotFoundError("Product not found");

      if (change < 0) {
        const ok = await productRepository.decrementStockIfAvailable(productId, businessId, -change, tx);
        if (!ok) throw new ValidationError(`Cannot reduce stock by ${-change}; only ${product.stock} available`);
      } else {
        await productRepository.incrementStock(productId, businessId, change, tx);
      }

      await inventoryLogRepository.record(tx, {
        businessId,
        productId,
        change,
        reason: "MANUAL_ADJUSTMENT",
        note,
      });

      const updated = await productRepository.findByIdScoped(productId, businessId, tx);

      if (updated && updated.stock <= updated.minStock) {
        // Fire-and-forget-ish: notification failure shouldn't fail the
        // stock adjustment transaction, so it's outside the transaction
        // itself and errors are swallowed with a log rather than thrown.
        notificationService
          .notifyOwnersAndManagers(
            businessId,
            "LOW_STOCK",
            `${updated.name} is low on stock (${updated.stock} left, minimum ${updated.minStock}).`
          )
          .catch((err) => console.error("[notification] failed to send low-stock alert:", err.message));
      }

      return updated;
    });
  },
};
