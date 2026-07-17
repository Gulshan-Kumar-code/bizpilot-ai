import { parse } from "csv-parse/sync";
import { z } from "zod";
import { productRepository } from "../repositories/product.repository";
import { categoryRepository } from "../repositories/category.repository";
import { prisma } from "../lib/prisma";
import { ValidationError } from "../utils/errors";

const csvRowSchema = z.object({
  name: z.string().trim().min(1),
  sku: z.string().trim().optional(),
  barcode: z.string().trim().optional(),
  price: z.coerce.number().positive(),
  discountPct: z.coerce.number().min(0).max(100).optional().default(0),
  stock: z.coerce.number().int().min(0).optional().default(0),
  minStock: z.coerce.number().int().min(0).optional().default(0),
  category: z.string().trim().optional(),
  description: z.string().trim().optional(),
  tags: z.string().trim().optional(),
});

interface ImportResult {
  created: number;
  skipped: { row: number; reason: string }[];
}

export const productImportService = {
  // Expected CSV headers (case-insensitive, extra columns ignored):
  // name, sku, barcode, price, discountPct, stock, minStock, category, description, tags
  async importFromCsv(businessId: string, buffer: Buffer): Promise<ImportResult> {
    let records: Record<string, string>[];
    try {
      records = parse(buffer, {
        columns: (header: string[]) => header.map((h) => h.trim().toLowerCase()),
        skip_empty_lines: true,
        trim: true,
      });
    } catch (err: any) {
      throw new ValidationError(`Couldn't parse the CSV file: ${err.message}`);
    }

    if (records.length === 0) {
      throw new ValidationError("The CSV file has no data rows");
    }
    if (records.length > 1000) {
      throw new ValidationError("CSV import is limited to 1000 rows at a time");
    }

    const result: ImportResult = { created: 0, skipped: [] };
    const categoryCache = new Map<string, string>();

    for (let i = 0; i < records.length; i++) {
      const rowNumber = i + 2;
      const parsed = csvRowSchema.safeParse(records[i]);

      if (!parsed.success) {
        result.skipped.push({ row: rowNumber, reason: parsed.error.errors[0]?.message ?? "Invalid row" });
        continue;
      }

      const data = parsed.data;

      if (data.sku) {
        const conflict = await productRepository.findSkuConflict(businessId, data.sku);
        if (conflict) {
          result.skipped.push({ row: rowNumber, reason: `SKU "${data.sku}" already exists` });
          continue;
        }
      }

      let categoryId: string | undefined;
      if (data.category) {
        const key = data.category.toLowerCase();
        if (categoryCache.has(key)) {
          categoryId = categoryCache.get(key);
        } else {
          const existing = await prisma.category.findUnique({
            where: { businessId_name: { businessId, name: data.category } },
          });
          const category = existing ?? (await categoryRepository.create(businessId, data.category));
          categoryId = category.id;
          categoryCache.set(key, category.id);
        }
      }

      await productRepository.create(businessId, {
        name: data.name,
        sku: data.sku,
        barcode: data.barcode,
        price: data.price,
        discountPct: data.discountPct,
        stock: data.stock,
        minStock: data.minStock,
        description: data.description,
        categoryId,
        tags: data.tags
          ? data.tags
              .split(";")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        images: [],
        isActive: true,
      });

      result.created++;
    }

    return result;
  },
};
