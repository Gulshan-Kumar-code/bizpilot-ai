import { customerRepository } from "../repositories/customer.repository";
import { NotFoundError } from "../utils/errors";

export const customerService = {
  create(businessId: string, data: { name: string; phone?: string; email?: string; address?: string; notes?: string }) {
    return customerRepository.create(businessId, data);
  },

  async getOne(id: string, businessId: string) {
    const customer = await customerRepository.findByIdScoped(id, businessId);
    if (!customer) throw new NotFoundError("Customer not found");
    return customer;
  },

  async update(id: string, businessId: string, data: Record<string, unknown>) {
    const result = await customerRepository.updateScoped(id, businessId, data);
    if (result.count === 0) throw new NotFoundError("Customer not found");
    return customerRepository.findByIdScoped(id, businessId);
  },

  list(businessId: string, search?: string) {
    return customerRepository.listScoped(businessId, search);
  },
};
