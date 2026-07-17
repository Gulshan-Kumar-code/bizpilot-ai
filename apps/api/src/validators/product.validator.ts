import { z } from "zod";

export const workingHoursSchema = z
  .record(
    z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
    z.object({ open: z.string(), close: z.string(), closed: z.boolean().optional() })
  )
  .optional();

export const updateBusinessProfileSchema = z.object({
  logoUrl: z.string().url().optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().email().optional().nullable(),
  addressLine: z.string().trim().max(255).optional().nullable(),
  country: z.string().trim().max(100).optional().nullable(),
  timezone: z.string().trim().max(100).optional(),
  currency: z.string().trim().length(3).optional(),
  taxRatePercent: z.coerce.number().min(0).max(100).optional(),
  deliveryCharge: z.coerce.number().min(0).optional(),
  workingHours: workingHoursSchema,
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const createProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  categoryId: z.string().cuid().optional().nullable(),
  sku: z.string().trim().max(64).optional(),
  barcode: z.string().trim().max(64).optional(),
  price: z.coerce.number().positive("Price must be greater than 0"),
  discountPct: z.coerce.number().min(0).max(100).default(0),
  stock: z.coerce.number().int().min(0).default(0),
  minStock: z.coerce.number().int().min(0).default(0),
  tags: z.array(z.string().trim().max(40)).max(20).default([]),
  images: z.array(z.string().url()).max(10).default([]),
  isActive: z.boolean().default(true),
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  categoryId: z.string().cuid().optional(),
  inStock: z.coerce.boolean().optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const inventoryAdjustSchema = z.object({
  productId: z.string().cuid(),
  change: z.coerce.number().int().refine((n) => n !== 0, "Adjustment must be non-zero"),
  note: z.string().trim().max(500).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
