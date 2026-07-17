import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();
const hasOpenAI = !!process.env.OPENAI_API_KEY;

const owner = { name: "AI Owner", email: `ai-owner-${Date.now()}@example.com`, password: "StrongPass1" };
let token: string;
let businessId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: owner.email } });
  await prisma.$disconnect();
});

describe("Phase 7 — AI agent (validation and tenant isolation, no LLM calls required)", () => {
  beforeAll(async () => {
    const registerRes = await request(app).post("/api/auth/register").send(owner);
    token = registerRes.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: `AI Test Business ${Date.now()}` });
    businessId = businessRes.body.business.id;
  });

  it("requires a non-empty message", async () => {
    const res = await request(app)
      .post(`/api/businesses/${businessId}/ai/chat`)
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "" });
    expect(res.status).toBe(422);
  });

  it("returns 403 for a non-member of the business", async () => {
    const outsider = { name: "AI Outsider", email: `ai-outsider-${Date.now()}@example.com`, password: "StrongPass1" };
    const outsiderRes = await request(app).post("/api/auth/register").send(outsider);

    const res = await request(app)
      .post(`/api/businesses/${businessId}/ai/chat`)
      .set("Authorization", `Bearer ${outsiderRes.body.accessToken}`)
      .send({ message: "How much revenue did we make?" });
    expect(res.status).toBe(403);
  });

  it("rejects a confirm call for a conversation that doesn't exist", async () => {
    const res = await request(app)
      .post(`/api/businesses/${businessId}/ai/confirm`)
      .set("Authorization", `Bearer ${token}`)
      .send({ conversationId: "nonexistent-convo", toolCallId: "fake", approve: true });
    expect(res.status).toBe(422);
  });
});

describe.skipIf(!hasOpenAI)("Phase 7 — AI agent live behavior (requires OPENAI_API_KEY)", () => {
  it("answers a read-only analytics question without requiring confirmation", async () => {
    const res = await request(app)
      .post(`/api/businesses/${businessId}/ai/chat`)
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "What's our total revenue in the last 7 days?" });

    expect(res.status).toBe(200);
    expect(res.body.pendingAction).toBeNull();
    expect(typeof res.body.reply).toBe("string");
  }, 30000);

  it("pauses for confirmation before creating an order", async () => {
    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "AI Test Widget", price: 500, stock: 10 });

    const customerRes = await request(app)
      .post(`/api/businesses/${businessId}/customers`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "AI Test Customer" });

    const chatRes = await request(app)
      .post(`/api/businesses/${businessId}/ai/chat`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        message: `Create an order for customer ID ${customerRes.body.customer.id} with 1 unit of product ID ${productRes.body.product.id}`,
      });

    expect(chatRes.status).toBe(200);
    expect(chatRes.body.pendingAction).not.toBeNull();
    expect(chatRes.body.pendingAction.name).toBe("createOrder");

    const productCheck = await request(app)
      .get(`/api/businesses/${businessId}/products/${productRes.body.product.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(productCheck.body.product.stock).toBe(10);

    const confirmRes = await request(app)
      .post(`/api/businesses/${businessId}/ai/confirm`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        conversationId: chatRes.body.conversationId,
        toolCallId: chatRes.body.pendingAction.toolCallId,
        approve: true,
      });

    expect(confirmRes.status).toBe(200);

    const productAfter = await request(app)
      .get(`/api/businesses/${businessId}/products/${productRes.body.product.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(productAfter.body.product.stock).toBe(9);
  }, 30000);
});
