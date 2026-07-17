import { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const membershipRepository = {
  create(userId: string, businessId: string, role: Role) {
    return prisma.membership.create({ data: { userId, businessId, role } });
  },

  findForUserAndBusiness(userId: string, businessId: string) {
    return prisma.membership.findUnique({
      where: { userId_businessId: { userId, businessId } },
    });
  },

  listForUser(userId: string) {
    return prisma.membership.findMany({
      where: { userId },
      include: { business: true },
      orderBy: { createdAt: "asc" },
    });
  },

  async listOwnerAndManagerUserIds(businessId: string): Promise<string[]> {
    const rows = await prisma.membership.findMany({
      where: { businessId, role: { in: ["OWNER", "MANAGER"] } },
      select: { userId: true },
    });
    return rows.map((r) => r.userId);
  },

  listMembersForBusiness(businessId: string) {
    return prisma.membership.findMany({
      where: { businessId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    });
  },
};
