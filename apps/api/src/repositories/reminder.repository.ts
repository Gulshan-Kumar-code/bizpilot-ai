import { prisma } from "../lib/prisma";

export const reminderRepository = {
  create(businessId: string, note: string, dueAt?: Date) {
    return prisma.reminder.create({ data: { businessId, note, dueAt } });
  },

  listForBusiness(businessId: string) {
    return prisma.reminder.findMany({
      where: { businessId, isDone: false },
      orderBy: { dueAt: "asc" },
      take: 50,
    });
  },
};
