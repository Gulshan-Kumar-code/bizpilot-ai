import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

const owner = { name: "Storefront Owner", email: `storefront-owner-${Date.now()}@example.com`, password: "StrongPass1" };
let token: string;
let businessId: string;
let businessSlug: string;
let productId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: owner.email } });
  await prisma.$disconnect();
});

describe("Public storefront", () => {
  beforeAll(async () => {
    const registerRes = await request(app).post("/api/auth/register").send(owner);
    token = registerRes.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: `Storefront Test ${Date.now()}` });
    businessId = businessRes.body.business.id;
    businessSlug = businessRes.body.business.slug;

    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Public Widget", price: 400, stock: 5 });
    productId = productRes.body.product.id;

    await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Hidden Widget", price: 400, stock: 5, isActive: false });
  });

  it("returns 404 for a slug that doesn't exist", async () => {
    const res = await request(app).get(`/api/public/no-such-store-${Date.now()}`);
    expect(res.status).toBe(404);
  });

  it("returns public storefront info without requiring auth", async () => {
    const res = await request(app).get(`/api/public/${businessSlug}`);
    expect(res.status).toBe(200);
    expect(res.body.storefront.slug).toBe(businessSlug);
  });

  it("only lists active products", async () => {
    const res = await request(app).get(`/api/public/${businessSlug}/products`);
    expect(res.status).toBe(200);
    expect(res.body.items.some((p: any) => p.name === "Public Widget")).toBe(true);
    expect(res.body.items.some((p: any) => p.name === "Hidden Widget")).toBe(false);
  });

  it("creates an order without authentication and deducts stock via the same transaction-safe path", async () => {
    const res = await request(app)
      .post(`/api/public/${businessSlug}/orders`)
      .send({
        customer: { name: "Walk-in Customer", phone: "03001234567" },
        items: [{ productId, quantity: 2 }],
      });
    expect(res.status).toBe(201);

    const productCheck = await request(app)
      .get(`/api/businesses/${businessId}/products/${productId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(productCheck.body.product.stock).toBe(3);
  });

  it("rejects an empty cart", async () => {
    const res = await request(app)
      .post(`/api/public/${businessSlug}/orders`)
      .send({ customer: { name: "Test", phone: "0300" }, items: [] });
    expect(res.status).toBe(422);
  });
});

describe("CSV product import", () => {
  let importBusinessId: string;

  beforeAll(async () => {
    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: `CSV Import Test ${Date.now()}` });
    importBusinessId = businessRes.body.business.id;
  });

  it("imports valid rows and skips invalid ones with a reason", async () => {
    const csv = [
      "name,sku,price,stock,category",
      "Cotton Shirt,SHIRT-001,1500,20,Clothing",
      "Denim Jeans,JEANS-001,3500,10,Clothing",
      ",BAD-001,999,5,Clothing",
      "Free Item,FREE-001,-5,5,Clothing",
    ].join("\n");

    const res = await request(app)
      .post(`/api/businesses/${importBusinessId}/products/import`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from(csv), { filename: "products.csv", contentType: "text/csv" });

    expect(res.status).toBe(200);
    expect(res.body.created).toBe(2);
    expect(res.body.skipped.length).toBe(2);
  });

  it("skips a row with a duplicate SKU on re-import", async () => {
    const csv = "name,sku,price,stock\nCotton Shirt Again,SHIRT-001,1600,5";
    const res = await request(app)
      .post(`/api/businesses/${importBusinessId}/products/import`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from(csv), { filename: "products2.csv", contentType: "text/csv" });

    expect(res.status).toBe(200);
    expect(res.body.created).toBe(0);
    expect(res.body.skipped[0].reason).toMatch(/already exists/);
  });
});
