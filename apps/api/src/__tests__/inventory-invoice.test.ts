import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

const owner = { name: "Inventory Test Owner", email: `inv-owner-${Date.now()}@example.com`, password: "StrongPass1" };
let token: string;
let businessId: string;
let productId: string;
let customerId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: owner.email } });
  await prisma.$disconnect();
});

describe("Phase 4 — Inventory & Invoices", () => {
  beforeAll(async () => {
    const registerRes = await request(app).post("/api/auth/register").send(owner);
    token = registerRes.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: `Inventory Test Business ${Date.now()}` });
    businessId = businessRes.body.business.id;

    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Tracked Item", price: 250, stock: 10, minStock: 3 });
    productId = productRes.body.product.id;

    const customerRes = await request(app)
      .post(`/api/businesses/${businessId}/customers`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Invoice Customer" });
    customerId = customerRes.body.customer.id;
  });

  it("writes an ORDER_PLACED inventory log when an order is created", async () => {
    const orderRes = await request(app)
      .post(`/api/businesses/${businessId}/orders`)
      .set("Authorization", `Bearer ${token}`)
      .send({ customerId, items: [{ productId, quantity: 2 }] });
    expect(orderRes.status).toBe(201);

    const logsRes = await request(app)
      .get(`/api/businesses/${businessId}/inventory/logs`)
      .set("Authorization", `Bearer ${token}`);

    expect(logsRes.status).toBe(200);
    const log = logsRes.body.logs.find((l: any) => l.orderId === orderRes.body.order.id);
    expect(log).toBeDefined();
    expect(log.change).toBe(-2);
    expect(log.reason).toBe("ORDER_PLACED");
  });

  it("flags a product as low stock once it drops to/below minStock", async () => {
    await request(app)
      .post(`/api/businesses/${businessId}/inventory/adjust`)
      .set("Authorization", `Bearer ${token}`)
      .send({ productId, change: -6, note: "damaged stock" });

    const lowStockRes = await request(app)
      .get(`/api/businesses/${businessId}/inventory/low-stock`)
      .set("Authorization", `Bearer ${token}`);

    expect(lowStockRes.status).toBe(200);
    expect(lowStockRes.body.products.some((p: any) => p.id === productId)).toBe(true);
  });

  it("rejects a manual adjustment that would take stock negative", async () => {
    const res = await request(app)
      .post(`/api/businesses/${businessId}/inventory/adjust`)
      .set("Authorization", `Bearer ${token}`)
      .send({ productId, change: -1000 });
    expect(res.status).toBe(422);
  });

  it("generates an invoice for an order and can download the PDF", async () => {
    const orderRes = await request(app)
      .post(`/api/businesses/${businessId}/orders`)
      .set("Authorization", `Bearer ${token}`)
      .send({ customerId, items: [{ productId, quantity: 1 }] });

    const invoiceRes = await request(app)
      .post(`/api/businesses/${businessId}/orders/${orderRes.body.order.id}/invoice`)
      .set("Authorization", `Bearer ${token}`);

    expect(invoiceRes.status).toBe(201);
    expect(invoiceRes.body.invoice.invoiceNo).toMatch(/^INV-\d{4}$/);

    const downloadRes = await request(app)
      .get(`/api/businesses/${businessId}/invoices/${invoiceRes.body.invoice.id}/download`)
      .set("Authorization", `Bearer ${token}`);

    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers["content-type"]).toBe("application/pdf");
  });

  it("is idempotent — calling invoice generation twice returns the same invoice", async () => {
    const orderRes = await request(app)
      .post(`/api/businesses/${businessId}/orders`)
      .set("Authorization", `Bearer ${token}`)
      .send({ customerId, items: [{ productId, quantity: 1 }] });

    const first = await request(app)
      .post(`/api/businesses/${businessId}/orders/${orderRes.body.order.id}/invoice`)
      .set("Authorization", `Bearer ${token}`);
    const second = await request(app)
      .post(`/api/businesses/${businessId}/orders/${orderRes.body.order.id}/invoice`)
      .set("Authorization", `Bearer ${token}`);

    expect(first.body.invoice.id).toBe(second.body.invoice.id);
  });
});
