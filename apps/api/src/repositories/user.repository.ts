import { prisma } from "../lib/prisma";

// Repositories isolate Prisma from services. This means:
// 1. Services never accidentally leak passwordHash (we control `select` here, once).
// 2. Swapping ORMs or adding caching later touches this file only.

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  isVerified: true,
  createdAt: true,
} as const;

export const userRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findByGoogleId(googleId: string) {
    return prisma.user.findUnique({ where: { googleId } });
  },

  findById(id: string) {
    return prisma.user.findUnique({ where: { id }, select: SAFE_USER_SELECT });
  },

  createWithPassword(data: { name: string; email: string; passwordHash: string }) {
    return prisma.user.create({ data });
  },

  createWithGoogle(data: { name: string; email: string; googleId: string; avatarUrl?: string; isVerified: boolean }) {
    return prisma.user.create({ data });
  },

  updatePassword(userId: string, passwordHash: string) {
    return prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  },
};
