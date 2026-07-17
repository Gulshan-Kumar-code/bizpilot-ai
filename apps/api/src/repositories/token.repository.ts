import { prisma } from "../lib/prisma";

export const tokenRepository = {
  createRefreshToken(data: { tokenHash: string; family: string; userId: string; expiresAt: Date }) {
    return prisma.refreshToken.create({ data });
  },

  findByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({ where: { tokenHash } });
  },

  revoke(tokenHash: string) {
    return prisma.refreshToken.update({ where: { tokenHash }, data: { revoked: true } });
  },

  // Called when a revoked/used token is presented again — the whole family
  // is compromised (likely stolen), so kill every token issued from that login.
  revokeFamily(family: string) {
    return prisma.refreshToken.updateMany({ where: { family }, data: { revoked: true } });
  },

  createPasswordResetToken(data: { tokenHash: string; userId: string; expiresAt: Date }) {
    return prisma.passwordResetToken.create({ data });
  },

  findPasswordResetToken(tokenHash: string) {
    return prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  },

  markPasswordResetTokenUsed(id: string) {
    return prisma.passwordResetToken.update({ where: { id }, data: { used: true } });
  },
};
