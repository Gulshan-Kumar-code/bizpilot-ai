import { Role } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const invitationRepository = {
  create(businessId: string, email: string, role: Role, tokenHash: string, expiresAt: Date) {
    return prisma.invitation.create({ data: { businessId, email, role, tokenHash, expiresAt } });
  },

  findByTokenHash(tokenHash: string) {
    return prisma.invitation.findUnique({ where: { tokenHash } });
  },

  listPendingForBusiness(businessId: string) {
    return prisma.invitation.findMany({
      where: { businessId, acceptedAt: null, revokedAt: null },
      orderBy: { createdAt: "desc" },
    });
  },

  markAccepted(id: string) {
    return prisma.invitation.update({ where: { id }, data: { acceptedAt: new Date() } });
  },

  revokeScoped(id: string, businessId: string) {
    return prisma.invitation.updateMany({
      where: { id, businessId, acceptedAt: null },
      data: { revokedAt: new Date() },
    });
  },
};
