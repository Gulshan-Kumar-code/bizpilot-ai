import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

const ownerA = { name: "Tenant A Owner", email: `tenant-a-${Date.now()}@example.com`, password: "StrongPass1" };
const ownerB = { name: "Tenant B Owner", email: `tenant-b-${Date.now()}@example.com`, password: "StrongPass1" };

let tokenA: string;
let tokenB: string;
let businessAId: string;
let productAId: string;
let customerAId: string;
let orderAId: string;
let invoiceAId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: [ownerA.email, ownerB.email] } } });
  await prisma.$disconnect();
});

describe("Phase 9 — Cross-tenant isolation sweep", () => {
  beforeAll(async () => {
    const resA = await request(app).post("/api/auth/register").send(ownerA);
    tokenA = resA.body.accessToken;
    const resB = await request(app).post("/api/auth/register").send(ownerB);
    tokenB = resB.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: `Tenant Sweep Business ${Date.now()}` });
    businessAId = businessRes.body.business.id;

    const productRes = await request(app)
      .post(`/api/businesses/${businessAId}/products`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Sweep Product", price: 300, stock: 10 });
    productAId = productRes.body.product.id;

    const customerRes = await request(app)
      .post(`/api/businesses/${businessAId}/customers`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Sweep Customer" });
    customerAId = customerRes.body.customer.id;

    const orderRes = await request(app)
      .post(`/api/businesses/${businessAId}/orders`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ customerId: customerAId, items: [{ productId: productAId, quantity: 1 }] });
    orderAId = orderRes.body.order.id;

    const invoiceRes = await request(app)
      .post(`/api/businesses/${businessAId}/orders/${orderAId}/invoice`)
      .set("Authorization", `Bearer ${tokenA}`);
    invoiceAId = invoiceRes.body.invoice.id;
  });

  it("blocks reading another business's customer by ID", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessAId}/customers/${customerAId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it("blocks reading another business's order by ID", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessAId}/orders/${orderAId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it("blocks changing another business's order status", async () => {
    const res = await request(app)
      .patch(`/api/businesses/${businessAId}/orders/${orderAId}/status`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ status: "CONFIRMED" });
    expect(res.status).toBe(403);
  });

  it("blocks reading another business's inventory logs", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessAId}/inventory/logs`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it("blocks manually adjusting another business's product stock", async () => {
    const res = await request(app)
      .post(`/api/businesses/${businessAId}/inventory/adjust`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ productId: productAId, change: -1 });
    expect(res.status).toBe(403);
  });

  it("blocks downloading another business's invoice", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessAId}/invoices/${invoiceAId}/download`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it("blocks listing another business's members and invitations", async () => {
    const membersRes = await request(app)
      .get(`/api/businesses/${businessAId}/members`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(membersRes.status).toBe(403);

    const invitesRes = await request(app)
      .get(`/api/businesses/${businessAId}/invitations`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(invitesRes.status).toBe(403);
  });

  it("blocks reading another business's analytics and activity logs", async () => {
    const analyticsRes = await request(app)
      .get(`/api/businesses/${businessAId}/analytics?range=7d`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(analyticsRes.status).toBe(403);

    const logsRes = await request(app)
      .get(`/api/businesses/${businessAId}/activity-logs`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(logsRes.status).toBe(403);
  });
});
