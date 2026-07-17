import { prisma } from "../lib/prisma";
import { membershipRepository } from "../repositories/membership.repository";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const businessService = {
  async create(userId: string, name: string) {
    const baseSlug = slugify(name) || "business";

    // Runs business creation + OWNER membership assignment atomically —
    // if either fails, neither persists. Otherwise you can end up with an
    // orphaned Business row and no owner able to access it.
    return prisma.$transaction(async (tx) => {
      let slug = baseSlug;
      let attempt = 0;
      // Resolve slug collisions deterministically rather than trusting the
      // client to supply a unique one.
      while (await tx.business.findUnique({ where: { slug } })) {
        attempt += 1;
        slug = `${baseSlug}-${attempt}`;
      }

      const business = await tx.business.create({ data: { name, slug } });
      await tx.membership.create({
        data: { userId, businessId: business.id, role: "OWNER" },
      });

      return business;
    });
  },

  listForUser(userId: string) {
    return membershipRepository.listForUser(userId);
  },
};
