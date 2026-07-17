import { z } from "zod";

export const publicProductQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  categoryId: z.string().cuid().optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

export const publicOrderSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(1).max(150),
    phone: z.string().trim().min(5).max(30),
    email: z.string().trim().email().optional().or(z.literal("")),
    address: z.string().trim().max(255).optional(),
  }),
  items: z
    .array(z.object({ productId: z.string().cuid(), quantity: z.number().int().positive() }))
    .min(1, "Your cart is empty"),
});
