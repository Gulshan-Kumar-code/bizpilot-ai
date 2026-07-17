import { businessProfileRepository } from "../repositories/business-profile.repository";

export const businessProfileService = {
  async get(businessId: string) {
    const profile = await businessProfileRepository.findByBusinessId(businessId);
    // Return sane defaults even before the owner has saved anything —
    // the frontend settings form shouldn't need to special-case "no profile yet".
    return (
      profile ?? {
        businessId,
        logoUrl: null,
        phone: null,
        email: null,
        addressLine: null,
        country: null,
        timezone: "Asia/Karachi",
        currency: "PKR",
        taxRatePercent: 0,
        deliveryCharge: 0,
        workingHours: null,
      }
    );
  },

  update(businessId: string, data: Record<string, unknown>) {
    return businessProfileRepository.upsert(businessId, data as any);
  },
};
