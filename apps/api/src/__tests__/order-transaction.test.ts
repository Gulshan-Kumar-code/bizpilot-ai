import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

// This is the single most important test in Phase 3: it proves that when
// two requests race to buy the last unit of the same product, only ONE
// order can succeed — the other must fail cleanly with 409, never both
// succeeding and leaving stock at -1.
const app = createApp();

const owner = { name: "Race Test Owner", email: `race-owner-${Date.now()}@example.com`, password: "StrongPass1" };
let token: string;
let businessId: string;
let productId: string;
let customerId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: owner.email } });
  await prisma.$disconnect();
});

describe("Order creation — concurrency and correctness", () => {
  beforeAll(async () => {
    const registerRes = await request(app).post("/api/auth/register").send(owner);
    token = registerRes.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: `Race Test Business ${Date.now()}` });
    businessId = businessRes.body.business.id;

    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Last Unit Item", price: 1000, stock: 1 });
    productId = productRes.body.product.id;

    const customerRes = await request(app)
      .post(`/api/businesses/${businessId}/customers`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Test Customer" });
    customerId = customerRes.body.customer.id;
  });

  it("only allows ONE of two concurrent orders for the last unit of stock to succeed", async () => {
    const orderPayload = { customerId, items: [{ productId, quantity: 1 }] };

    const [resA, resB] = await Promise.all([
      request(app).post(`/api/businesses/${businessId}/orders`).set("Authorization", `Bearer ${token}`).send(orderPayload),
      request(app).post(`/api/businesses/${businessId}/orders`).set("Authorization", `Bearer ${token}`).send(orderPayload),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 409]);

    const product = await prisma.product.findUnique({ where: { id: productId } });
    expect(product?.stock).toBe(0); // never goes negative, never stays at 1
  });

  it("computes subtotal, tax, delivery fee and total correctly", async () => {
    await request(app)
      .put(`/api/businesses/${businessId}/profile`)
      .set("Authorization", `Bearer ${token}`)
      .send({ taxRatePercent: 10, deliveryCharge: 100 });

    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Priced Item", price: 500, stock: 10 });

    const orderRes = await request(app)
      .post(`/api/businesses/${businessId}/orders`)
      .set("Authorization", `Bearer ${token}`)
      .send({ customerId, items: [{ productId: productRes.body.product.id, quantity: 2 }] });

    expect(orderRes.status).toBe(201);
    // subtotal = 500 * 2 = 1000, tax = 10% of 1000 = 100, delivery = 100 -> total = 1200
    expect(Number(orderRes.body.order.subtotal)).toBe(1000);
    expect(Number(orderRes.body.order.taxAmount)).toBe(100);
    expect(Number(orderRes.body.order.total)).toBe(1200);
  });

  it("rejects an order for more stock than is available", async () => {
    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Low Stock Item", price: 100, stock: 2 });

    const res = await request(app)
      .post(`/api/businesses/${businessId}/orders`)
      .set("Authorization", `Bearer ${token}`)
      .send({ customerId, items: [{ productId: productRes.body.product.id, quantity: 5 }] });

    expect(res.status).toBe(409);

    const product = await prisma.product.findUnique({ where: { id: productRes.body.product.id } });
    expect(product?.stock).toBe(2); // untouched — the transaction rolled back
  });

  it("restores stock when an order is cancelled", async () => {
    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Cancel Test Item", price: 100, stock: 5 });
    const pid = productRes.body.product.id;

    const orderRes = await request(app)
      .post(`/api/businesses/${businessId}/orders`)
      .set("Authorization", `Bearer ${token}`)
      .send({ customerId, items: [{ productId: pid, quantity: 3 }] });

    let product = await prisma.product.findUnique({ where: { id: pid } });
    expect(product?.stock).toBe(2);

    await request(app)
      .post(`/api/businesses/${businessId}/orders/${orderRes.body.order.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    product = await prisma.product.findUnique({ where: { id: pid } });
    expect(product?.stock).toBe(5);
  });
});
