import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";
import { documentProcessingService } from "../services/document-processing.service";

const app = createApp();
const hasOpenAI = !!process.env.OPENAI_API_KEY;
const hasCloudinary = !!process.env.CLOUDINARY_CLOUD_NAME;

const owner = { name: "Doc Owner", email: `doc-owner-${Date.now()}@example.com`, password: "StrongPass1" };
let token: string;
let businessId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: owner.email } });
  await prisma.$disconnect();
});

describe("Phase 6 — Documents (tenant isolation, no external APIs required)", () => {
  beforeAll(async () => {
    const registerRes = await request(app).post("/api/auth/register").send(owner);
    token = registerRes.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: `Doc Test Business ${Date.now()}` });
    businessId = businessRes.body.business.id;
  });

  it("returns 403 for a non-member listing documents", async () => {
    const outsider = { name: "Doc Outsider", email: `doc-outsider-${Date.now()}@example.com`, password: "StrongPass1" };
    const outsiderRes = await request(app).post("/api/auth/register").send(outsider);

    const res = await request(app)
      .get(`/api/businesses/${businessId}/documents`)
      .set("Authorization", `Bearer ${outsiderRes.body.accessToken}`);
    expect(res.status).toBe(403);
  });

  it("rejects a non-PDF upload", async () => {
    const res = await request(app)
      .post(`/api/businesses/${businessId}/documents`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("not a pdf"), { filename: "notes.txt", contentType: "text/plain" });
    expect(res.status).toBe(422);
  });

  it("requires a search query", async () => {
    const res = await request(app)
      .get(`/api/businesses/${businessId}/documents/search`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(422);
  });
});

// These tests exercise the real pipeline (Cloudinary upload + OpenAI
// embeddings) and are skipped automatically if those credentials aren't
// present in the environment. Run locally with OPENAI_API_KEY and
// CLOUDINARY_* set to exercise them.
describe.skipIf(!hasOpenAI || !hasCloudinary)("Phase 6 — Document processing pipeline (requires real API keys)", () => {
  it("uploads a PDF, processes it, and makes it searchable", async () => {
    const minimalPdf = Buffer.from(
      "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
        "3 0 obj<</Type/Page/Parent 2 0 R/Resources<</Font<</F1 4 0 R>>>>/MediaBox[0 0 300 144]/Contents 5 0 R>>endobj\n" +
        "4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n" +
        "5 0 obj<</Length 73>>stream\nBT /F1 18 Tf 10 100 Td (Return policy: refunds within 30 days.) Tj ET\nendstream endobj\n" +
        "trailer<</Root 1 0 R>>"
    );

    const uploadRes = await request(app)
      .post(`/api/businesses/${businessId}/documents`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", minimalPdf, { filename: "return-policy.pdf", contentType: "application/pdf" });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.document.status).toBe("PROCESSING");

    await documentProcessingService.process(uploadRes.body.document.id);

    const getRes = await request(app)
      .get(`/api/businesses/${businessId}/documents/${uploadRes.body.document.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(getRes.body.document.status).toBe("READY");

    const searchRes = await request(app)
      .get(`/api/businesses/${businessId}/documents/search?q=refund policy`)
      .set("Authorization", `Bearer ${token}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.results.length).toBeGreaterThan(0);
    expect(searchRes.body.results[0].content).toMatch(/refund/i);
  });
});
