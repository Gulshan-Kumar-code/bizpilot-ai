import { activityLogRepository } from "../repositories/activity-log.repository";

export const activityLogService = {
  record(businessId: string, userId: string | null, action: string, metadata?: Record<string, unknown>) {
    return activityLogRepository.record(businessId, userId, action, metadata);
  },

  list(businessId: string) {
    return activityLogRepository.listForBusiness(businessId);
  },
};
