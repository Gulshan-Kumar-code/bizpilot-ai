import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

const owner = { name: "Team Owner", email: `team-owner-${Date.now()}@example.com`, password: "StrongPass1" };
const invitee = { name: "New Employee", email: `team-employee-${Date.now()}@example.com`, password: "StrongPass1" };
let ownerToken: string;
let businessId: string;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: [owner.email, invitee.email] } } });
  await prisma.$disconnect();
});

describe("Phase 8 — Employee Management, Notifications, Activity Logs", () => {
  beforeAll(async () => {
    const registerRes = await request(app).post("/api/auth/register").send(owner);
    ownerToken = registerRes.body.accessToken;

    const businessRes = await request(app)
      .post("/api/businesses")
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: `Team Test Business ${Date.now()}` });
    businessId = businessRes.body.business.id;
  });

  it("creates an invitation and logs it to the activity trail", async () => {
    const res = await request(app)
      .post(`/api/businesses/${businessId}/invitations`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ email: invitee.email, role: "EMPLOYEE" });
    expect(res.status).toBe(201);

    const logsRes = await request(app)
      .get(`/api/businesses/${businessId}/activity-logs`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(logsRes.body.logs.some((l: any) => l.action === "INVITATION_SENT")).toBe(true);
  });

  it("rejects acceptance with an invalid token", async () => {
    const registerRes = await request(app).post("/api/auth/register").send(invitee);
    const inviteeToken = registerRes.body.accessToken;

    const badAcceptRes = await request(app)
      .post(`/api/invitations/accept`)
      .set("Authorization", `Bearer ${inviteeToken}`)
      .send({ token: "not-a-real-token" });
    expect(badAcceptRes.status).toBe(401);

    const membersBefore = await request(app)
      .get(`/api/businesses/${businessId}/members`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(membersBefore.body.members.some((m: any) => m.email === invitee.email)).toBe(false);
  });

  it("allows an OWNER to invite another OWNER", async () => {
    const res = await request(app)
      .post(`/api/businesses/${businessId}/invitations`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ email: `another-owner-${Date.now()}@example.com`, role: "OWNER" });
    expect(res.status).toBe(201);
  });

  it("generates a LOW_STOCK notification for owners when stock drops to the minimum", async () => {
    const productRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ name: "Notif Test Item", price: 100, stock: 5, minStock: 5 });

    await request(app)
      .post(`/api/businesses/${businessId}/inventory/adjust`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ productId: productRes.body.product.id, change: -1, note: "test" });

    const notifRes = await request(app)
      .get(`/api/businesses/${businessId}/notifications`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.notifications.some((n: any) => n.type === "LOW_STOCK")).toBe(true);
  });

  it("marks a notification as read", async () => {
    const notifRes = await request(app)
      .get(`/api/businesses/${businessId}/notifications`)
      .set("Authorization", `Bearer ${ownerToken}`);
    const first = notifRes.body.notifications[0];

    const markRes = await request(app)
      .patch(`/api/businesses/${businessId}/notifications/${first.id}/read`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(markRes.status).toBe(204);

    const afterRes = await request(app)
      .get(`/api/businesses/${businessId}/notifications`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(afterRes.body.notifications.find((n: any) => n.id === first.id).isRead).toBe(true);
  });
});
