import { productService } from "../services/product.service";
import { orderService } from "../services/order.service";
import { inventoryService } from "../services/inventory.service";
import { invoiceService } from "../services/invoice.service";
import { analyticsService } from "../services/analytics.service";
import { documentService } from "../services/document.service";
import { reminderRepository } from "../repositories/reminder.repository";
import { customerRepository } from "../repositories/customer.repository";

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  // Mutating tools (create orders, adjust stock, generate invoices) require
  // explicit user confirmation in the chat UI before they execute — the
  // agent must never take an action with real money/stock consequences
  // from an ambiguous instruction without the person seeing and approving
  // exactly what will happen first.
  mutating: boolean;
  execute: (businessId: string, args: any) => Promise<unknown>;
}

export const tools: ToolDefinition[] = [
  {
    name: "searchProducts",
    description:
      "Search the business's product catalog by name, SKU, or barcode. Returns matching products with price and stock.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search term (product name, SKU, or barcode)" },
        inStockOnly: { type: "boolean", description: "If true, only return products with stock > 0" },
      },
      required: ["query"],
    },
    mutating: false,
    execute: async (businessId, args) => {
      const result = await productService.list(businessId, {
        search: args.query,
        inStock: args.inStockOnly,
        limit: 10,
      } as any);
      return result.items.map((p) => ({ id: p.id, name: p.name, price: p.price, stock: p.stock, sku: p.sku }));
    },
  },
  {
    name: "getCustomer",
    description: "Look up a customer by name or phone number, including their recent order history.",
    parameters: {
      type: "object",
      properties: { search: { type: "string", description: "Customer name or phone number" } },
      required: ["search"],
    },
    mutating: false,
    execute: async (businessId, args) => {
      const matches = await customerRepository.listScoped(businessId, args.search);
      return matches.slice(0, 5);
    },
  },
  {
    name: "getAnalytics",
    description: "Get business KPIs: revenue, order count, average order value, returning-customer rate, and growth.",
    parameters: {
      type: "object",
      properties: { range: { type: "string", enum: ["7d", "30d", "90d"], description: "Time window" } },
      required: ["range"],
    },
    mutating: false,
    execute: async (businessId, args) => {
      const dashboard = await analyticsService.getDashboard(businessId, args.range);
      return dashboard.kpis;
    },
  },
  {
    name: "searchKnowledgeBase",
    description: "Search the business's uploaded policy documents and manuals for relevant information.",
    parameters: {
      type: "object",
      properties: { query: { type: "string", description: "What to search for" } },
      required: ["query"],
    },
    mutating: false,
    execute: async (businessId, args) => documentService.search(businessId, args.query, 3),
  },
  {
    name: "createReminder",
    description: "Create a to-do reminder for the business owner (e.g. 'restock red dresses next week').",
    parameters: {
      type: "object",
      properties: {
        note: { type: "string", description: "What the reminder is about" },
        dueAt: { type: "string", description: "ISO date the reminder is due, if mentioned" },
      },
      required: ["note"],
    },
    mutating: false,
    execute: async (businessId, args) => {
      const reminder = await reminderRepository.create(
        businessId,
        args.note,
        args.dueAt ? new Date(args.dueAt) : undefined
      );
      return { id: reminder.id, note: reminder.note };
    },
  },
  {
    name: "createOrder",
    description: "Create a new order for a customer with one or more products. Requires user confirmation before executing.",
    parameters: {
      type: "object",
      properties: {
        customerId: { type: "string", description: "The customer's ID (use getCustomer first to find it)" },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: { productId: { type: "string" }, quantity: { type: "number" } },
            required: ["productId", "quantity"],
          },
        },
      },
      required: ["customerId", "items"],
    },
    mutating: true,
    execute: async (businessId, args) =>
      orderService.create(businessId, { customerId: args.customerId, items: args.items, discount: 0 }),
  },
  {
    name: "updateInventory",
    description: "Manually adjust a product's stock count (e.g. damaged goods, physical recount). Requires user confirmation.",
    parameters: {
      type: "object",
      properties: {
        productId: { type: "string" },
        change: { type: "number", description: "Positive to add stock, negative to remove" },
        note: { type: "string" },
      },
      required: ["productId", "change"],
    },
    mutating: true,
    execute: async (businessId, args) => inventoryService.adjust(businessId, args.productId, args.change, args.note),
  },
  {
    name: "generateInvoice",
    description: "Generate an invoice for an existing order. Requires user confirmation.",
    parameters: {
      type: "object",
      properties: { orderId: { type: "string" } },
      required: ["orderId"],
    },
    mutating: true,
    execute: async (businessId, args) => invoiceService.getOrCreateForOrder(businessId, args.orderId),
  },
];

export function getToolByName(name: string): ToolDefinition | undefined {
  return tools.find((t) => t.name === name);
}

export function toOpenAiToolSpecs() {
  return tools.map((t) => ({
    type: "function" as const,
    function: { name: t.name, description: t.description, parameters: t.parameters },
  }));
}
