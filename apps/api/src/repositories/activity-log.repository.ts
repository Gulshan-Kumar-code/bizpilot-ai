import { prisma } from "../lib/prisma";

export const activityLogRepository = {
  record(businessId: string, userId: string | null, action: string, metadata?: Record<string, unknown>) {
    return prisma.activityLog.create({ data: { businessId, userId, action, metadata } });
  },

  listForBusiness(businessId: string, limit = 50) {
    return prisma.activityLog.findMany({
      where: { businessId },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  },
};
