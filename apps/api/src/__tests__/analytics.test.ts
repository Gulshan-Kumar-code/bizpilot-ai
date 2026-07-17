import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

const owner = { name: "Analytics Owner", email: `analytics-owner-${Date.now()}@example.com`, password: "StrongPass1" };
let token: string;
let businessId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: owner.email } });
  await prisma.$disconnect();
});

describe("Phase 5 — Analytics", () => {
  beforeAll(async () => {
    const registerRes = await request(app).post("/api/auth/register").send(owner);
    token = registerRes.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: `Analytics Test Business ${Date.now()}` });
    businessId = businessRes.body.business.id;

    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Analytics Item", price: 200, stock: 100 });

    const customerRes = await request(app)
      .post(`/api/businesses/${businessId}/customers`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Analytics Customer" });

    await request(app)
      .post(`/api/businesses/${businessId}/orders`)
      .set("Authorization", `Bearer ${token}`)
      .send({ customerId: customerRes.body.customer.id, items: [{ productId: productRes.body.product.id, quantity: 1 }] });

    await request(app)
      .post(`/api/businesses/${businessId}/orders`)
      .set("Authorization", `Bearer ${token}`)
      .send({ customerId: customerRes.body.customer.id, items: [{ productId: productRes.body.product.id, quantity: 2 }] });
  });

  it("rejects an invalid range", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessId}/analytics?range=invalid`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  it("returns correct KPI totals for today's orders", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessId}/analytics?range=7d`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.kpis.totalRevenue).toBe(600);
    expect(res.body.kpis.totalOrders).toBe(2);
    expect(res.body.kpis.avgOrderValue).toBe(300);
    expect(res.body.series.length).toBe(7);
  });

  it("denies non-members access to analytics", async () => {
    const outsider = { name: "Outsider", email: `analytics-outsider-${Date.now()}@example.com`, password: "StrongPass1" };
    const outsiderRes = await request(app).post("/api/auth/register").send(outsider);

    const res = await request(app)
      .get(`/api/businesses/${businessId}/analytics?range=7d`)
      .set("Authorization", `Bearer ${outsiderRes.body.accessToken}`);
    expect(res.status).toBe(403);
  });
});
