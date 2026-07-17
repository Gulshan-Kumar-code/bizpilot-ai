import { OrderStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { orderRepository } from "../repositories/order.repository";
import { productRepository } from "../repositories/product.repository";
import { businessProfileRepository } from "../repositories/business-profile.repository";
import { inventoryLogRepository } from "../repositories/inventory.repository";
import { InsufficientStockError, NotFoundError, ValidationError } from "../utils/errors";
import { notificationService } from "./notification.service";
import { activityLogService } from "./activity-log.service";
import type { CreateOrderInput, OrderQuery } from "../validators/order.validator";

function round2(n: number): string {
  return n.toFixed(2);
}

export const orderService = {
  // The entire order — item pricing, stock deduction, order + line items,
  // and the initial timeline event — happens inside ONE Postgres transaction.
  // If anything fails (including insufficient stock on any single item),
  // NOTHING commits: no partial order, no partial stock deduction.
  async create(businessId: string, input: CreateOrderInput, userId?: string) {
    const order = await prisma.$transaction(async (tx) => {
      const profile = await businessProfileRepository.findByBusinessId(businessId);
      const taxRate = profile ? Number(profile.taxRatePercent) : 0;
      const deliveryFee = profile ? Number(profile.deliveryCharge) : 0;

      let subtotal = 0;
      const lineItems: { productId: string; quantity: number; unitPrice: string }[] = [];

      for (const item of input.items) {
        const product = await productRepository.findByIdScoped(item.productId, businessId, tx);
        if (!product) {
          throw new NotFoundError(`Product ${item.productId} not found in this business`);
        }
        if (!product.isActive) {
          throw new ValidationError(`Product "${product.name}" is not currently active`);
        }

        const decremented = await productRepository.decrementStockIfAvailable(
          item.productId,
          businessId,
          item.quantity,
          tx
        );
        if (!decremented) {
          throw new InsufficientStockError(
            `Not enough stock for "${product.name}" (requested ${item.quantity}, available ${product.stock})`
          );
        }

        const unitPrice = Number(product.price) * (1 - Number(product.discountPct) / 100);
        subtotal += unitPrice * item.quantity;
        lineItems.push({ productId: item.productId, quantity: item.quantity, unitPrice: round2(unitPrice) });
      }

      const taxAmount = subtotal * (taxRate / 100);
      const total = subtotal + taxAmount + deliveryFee - input.discount;

      if (total < 0) {
        throw new ValidationError("Discount cannot exceed the order total");
      }

      const createdOrder = await orderRepository.create(tx, {
        businessId,
        customerId: input.customerId,
        subtotal: round2(subtotal),
        taxAmount: round2(taxAmount),
        deliveryFee: round2(deliveryFee),
        discount: round2(input.discount),
        total: round2(total),
        items: lineItems,
      });

      for (const item of lineItems) {
        await inventoryLogRepository.record(tx, {
          businessId,
          productId: item.productId,
          change: -item.quantity,
          reason: "ORDER_PLACED",
          orderId: createdOrder.id,
        });
      }

      return createdOrder;
    });

    activityLogService
      .record(businessId, userId ?? null, "ORDER_CREATED", { orderId: order.id, total: order.total })
      .catch((err) => console.error("[activity-log] failed:", err.message));

    // Check post-order stock levels for low-stock alerts, outside the
    // transaction since a notification failure shouldn't roll back a
    // successful order.
    for (const item of order.items) {
      if (item.product.stock <= item.product.minStock) {
        notificationService
          .notifyOwnersAndManagers(
            businessId,
            "LOW_STOCK",
            `${item.product.name} is low on stock (${item.product.stock} left, minimum ${item.product.minStock}).`
          )
          .catch((err) => console.error("[notification] failed to send low-stock alert:", err.message));
      }
    }

    return order;
  },

  async getOne(id: string, businessId: string) {
    const order = await orderRepository.findByIdScoped(id, businessId);
    if (!order) throw new NotFoundError("Order not found");
    return order;
  },

  list(businessId: string, query: OrderQuery) {
    return orderRepository.listScoped(businessId, query);
  },

  async updateStatus(id: string, businessId: string, status: OrderStatus, note?: string, userId?: string) {
    const order = await orderRepository.findByIdScoped(id, businessId);
    if (!order) throw new NotFoundError("Order not found");

    if (order.status === "CANCELLED" || order.status === "DELIVERED") {
      throw new ValidationError(`Cannot change status of an order that is already ${order.status}`);
    }

    const restoresStock = status === "CANCELLED" || status === "RETURNED";

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.order.updateMany({ where: { id, businessId }, data: { status } });
      if (result.count === 0) throw new NotFoundError("Order not found");

      await tx.orderEvent.create({ data: { orderId: id, status, note } });

      if (restoresStock) {
        const reason = status === "CANCELLED" ? "ORDER_CANCELLED" : "ORDER_RETURNED";
        for (const item of order.items) {
          await productRepository.incrementStock(item.productId, businessId, item.quantity, tx);
          await inventoryLogRepository.record(tx, {
            businessId,
            productId: item.productId,
            change: item.quantity,
            reason,
            orderId: id,
          });
        }
      }

      return tx.order.findFirst({
        where: { id, businessId },
        include: { items: { include: { product: true } }, customer: true, timeline: true },
      });
    });

    activityLogService
      .record(businessId, userId ?? null, "ORDER_STATUS_CHANGED", { orderId: id, status })
      .catch((err) => console.error("[activity-log] failed:", err.message));

    if (status === "CANCELLED") {
      notificationService
        .notifyOwnersAndManagers(businessId, "ORDER_CANCELLED", `Order for ${order.customer.name} was cancelled.`)
        .catch((err) => console.error("[notification] failed:", err.message));
    }

    return updated;
  },

  async cancel(id: string, businessId: string, note?: string, userId?: string) {
    return this.updateStatus(id, businessId, "CANCELLED", note, userId);
  },
};
