import { Response } from "express";
import { prisma } from "../lib/prisma";
import { invoiceRepository } from "../repositories/invoice.repository";
import { orderRepository } from "../repositories/order.repository";
import { businessProfileRepository } from "../repositories/business-profile.repository";
import { NotFoundError, ValidationError } from "../utils/errors";
import { streamInvoicePdf } from "./pdf.service";

function formatInvoiceNumber(count: number): string {
  return `INV-${String(count).padStart(4, "0")}`;
}

export const invoiceService = {
  // Idempotent: calling this again for an order that already has an invoice
  // just returns the existing one instead of erroring or creating a duplicate.
  async getOrCreateForOrder(businessId: string, orderId: string) {
    const order = await orderRepository.findByIdScoped(orderId, businessId);
    if (!order) throw new NotFoundError("Order not found");

    const existing = await invoiceRepository.findByOrderId(orderId, businessId);
    if (existing) return existing;

    if (order.status === "CANCELLED") {
      throw new ValidationError("Cannot generate an invoice for a cancelled order");
    }

    // Sequential numbering generated inside a transaction: count + insert
    // happen atomically, and the @@unique([businessId, invoiceNo]) constraint
    // in the schema is the hard backstop if two requests ever race.
    return prisma.$transaction(async (tx) => {
      const count = await invoiceRepository.countForBusiness(tx, businessId);
      const invoiceNo = formatInvoiceNumber(count + 1);
      return invoiceRepository.create(tx, businessId, orderId, invoiceNo);
    });
  },

  async streamPdf(res: Response, businessId: string, invoiceId: string) {
    const invoice = await invoiceRepository.findByIdScoped(invoiceId, businessId);
    if (!invoice) throw new NotFoundError("Invoice not found");

    const order = await orderRepository.findByIdScoped(invoice.orderId, businessId);
    if (!order) throw new NotFoundError("Order not found");

    const profile = await businessProfileRepository.findByBusinessId(businessId);
    const business = await prisma.business.findUnique({ where: { id: businessId } });

    streamInvoicePdf(res, {
      invoiceNo: invoice.invoiceNo,
      businessName: business?.name ?? "Business",
      businessAddress: profile?.addressLine,
      businessPhone: profile?.phone,
      currency: profile?.currency ?? "PKR",
      customerName: order.customer.name,
      customerPhone: order.customer.phone,
      createdAt: order.createdAt,
      items: order.items.map((i) => ({ name: i.product.name, quantity: i.quantity, unitPrice: Number(i.unitPrice) })),
      subtotal: Number(order.subtotal),
      taxAmount: Number(order.taxAmount),
      deliveryFee: Number(order.deliveryFee),
      discount: Number(order.discount),
      total: Number(order.total),
    });
  },
};
