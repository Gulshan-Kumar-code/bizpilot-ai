import { prisma } from "../lib/prisma";

export const notificationRepository = {
  create(businessId: string, userId: string, type: string, message: string) {
    return prisma.notification.create({ data: { businessId, userId, type, message } });
  },

  createForUsers(businessId: string, userIds: string[], type: string, message: string) {
    return prisma.notification.createMany({
      data: userIds.map((userId) => ({ businessId, userId, type, message })),
    });
  },

  listForUser(businessId: string, userId: string) {
    return prisma.notification.findMany({
      where: { businessId, userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  },

  markReadScoped(id: string, userId: string) {
    return prisma.notification.updateMany({ where: { id, userId }, data: { isRead: true } });
  },

  markAllReadForUser(businessId: string, userId: string) {
    return prisma.notification.updateMany({ where: { businessId, userId, isRead: false }, data: { isRead: true } });
  },
};
