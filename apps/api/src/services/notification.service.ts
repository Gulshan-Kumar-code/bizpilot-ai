import { notificationRepository } from "../repositories/notification.repository";
import { membershipRepository } from "../repositories/membership.repository";

export const notificationService = {
  // Fires to every OWNER/MANAGER in the business — Employees generally
  // aren't the ones deciding on restocking or reviewing order issues.
  async notifyOwnersAndManagers(businessId: string, type: string, message: string) {
    const userIds = await membershipRepository.listOwnerAndManagerUserIds(businessId);
    if (userIds.length === 0) return;
    await notificationRepository.createForUsers(businessId, userIds, type, message);
  },

  listForUser(businessId: string, userId: string) {
    return notificationRepository.listForUser(businessId, userId);
  },

  async markRead(id: string, userId: string) {
    await notificationRepository.markReadScoped(id, userId);
  },

  async markAllRead(businessId: string, userId: string) {
    await notificationRepository.markAllReadForUser(businessId, userId);
  },
};
