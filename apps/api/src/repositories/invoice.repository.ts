import { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../lib/prisma";

type Db = PrismaClient | Prisma.TransactionClient;

export const invoiceRepository = {
  findByOrderId(orderId: string, businessId: string) {
    return prisma.invoice.findFirst({ where: { orderId, businessId } });
  },

  findByIdScoped(id: string, businessId: string) {
    return prisma.invoice.findFirst({ where: { id, businessId } });
  },

  countForBusiness(db: Db, businessId: string) {
    return db.invoice.count({ where: { businessId } });
  },

  create(db: Db, businessId: string, orderId: string, invoiceNo: string) {
    return db.invoice.create({ data: { businessId, orderId, invoiceNo } });
  },
};
