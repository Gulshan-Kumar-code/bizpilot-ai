import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

// This is the single most important test in Phase 2: it proves that a user
// in Business A's product data is completely invisible and unreachable to
// a user in Business B, even when they guess/know the product's ID directly.
const app = createApp();

const userA = { name: "Owner A", email: `owner-a-${Date.now()}@example.com`, password: "StrongPass1" };
const userB = { name: "Owner B", email: `owner-b-${Date.now()}@example.com`, password: "StrongPass1" };

let tokenA: string;
let tokenB: string;
let businessAId: string;
let productAId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: [userA.email, userB.email] } } });
  await prisma.$disconnect();
});

describe("Product tenant isolation", () => {
  beforeAll(async () => {
    const resA = await request(app).post("/api/auth/register").send(userA);
    tokenA = resA.body.accessToken;

    const resB = await request(app).post("/api/auth/register").send(userB);
    tokenB = resB.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: `Clay Co ${Date.now()}` });
    businessAId = businessRes.body.business.id;

    const productRes = await request(app)
      .post(`/api/businesses/${businessAId}/products`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ name: "Handmade Earrings", price: 1500, stock: 10 });
    productAId = productRes.body.product.id;
  });

  it("lets the owner read their own product", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessAId}/products/${productAId}`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.product.name).toBe("Handmade Earrings");
  });

  it("returns 403 when a non-member tries to access the business's products at all", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessAId}/products`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it("returns 403 when a non-member tries to fetch a specific product by ID directly", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessAId}/products/${productAId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it("returns 403 when a non-member tries to update the product", async () => {
    const res = await request(app)
      .put(`/api/businesses/${businessAId}/products/${productAId}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ price: 1 });
    expect(res.status).toBe(403);
  });

  it("returns 403 when a non-member tries to delete the product", async () => {
    const res = await request(app)
      .delete(`/api/businesses/${businessAId}/products/${productAId}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });
});
