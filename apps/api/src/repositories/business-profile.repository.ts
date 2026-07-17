import { prisma } from "../lib/prisma";
import { Prisma } from "@prisma/client";

export const businessProfileRepository = {
  findByBusinessId(businessId: string) {
    return prisma.businessProfile.findUnique({ where: { businessId } });
  },

  // upsert: a business has no profile row until first edited — avoids a
  // separate "initialize profile" step during business creation.
  upsert(businessId: string, data: Prisma.BusinessProfileUpdateInput) {
    return prisma.businessProfile.upsert({
      where: { businessId },
      update: data,
      create: { businessId, ...(data as Prisma.BusinessProfileCreateWithoutBusinessInput) },
    });
  },
};
