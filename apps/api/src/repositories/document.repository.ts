import { DocumentStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const documentRepository = {
  create(businessId: string, title: string, fileUrl: string) {
    return prisma.document.create({ data: { businessId, title, fileUrl } });
  },

  findByIdScoped(id: string, businessId: string) {
    return prisma.document.findFirst({ where: { id, businessId } });
  },

  // Unscoped lookup for internal use only (the background worker doesn't
  // have a request-scoped businessId to check against — the documentId
  // itself was only ever handed out via an authenticated, tenant-checked
  // upload request in the first place).
  findById(id: string) {
    return prisma.document.findUnique({ where: { id } });
  },

  listForBusiness(businessId: string) {
    return prisma.document.findMany({ where: { businessId }, orderBy: { createdAt: "desc" } });
  },

  updateStatus(id: string, status: DocumentStatus, errorMessage?: string) {
    return prisma.document.update({ where: { id }, data: { status, errorMessage } });
  },

  deleteScoped(id: string, businessId: string) {
    return prisma.document.deleteMany({ where: { id, businessId } });
  },
};
