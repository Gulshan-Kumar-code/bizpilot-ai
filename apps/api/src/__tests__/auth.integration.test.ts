import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

// Requires a real test Postgres (see docker-compose.yml `db-test` service)
// pointed to by DATABASE_URL in the test environment. These are NOT mocked —
// the whole point is to catch integration-level bugs (token rotation,
// tenant isolation) that unit tests with mocks would hide.
const app = createApp();

const testUser = {
  name: "Gulshan Test",
  email: `test-${Date.now()}@example.com`,
  password: "StrongPass1",
};

interface Session {
  cookieHeader: string; // combined "bp_refresh=...; bp_csrf=..." for the Cookie header
  csrfToken: string; // raw value for the X-CSRF-Token header
}

function extractSession(setCookieHeaders: string[]): Session {
  const refreshCookie = setCookieHeaders.find((c) => c.startsWith("bp_refresh="))!;
  const csrfCookie = setCookieHeaders.find((c) => c.startsWith("bp_csrf="))!;
  const csrfToken = csrfCookie.split(";")[0].split("=")[1];
  return {
    cookieHeader: `${refreshCookie.split(";")[0]}; ${csrfCookie.split(";")[0]}`,
    csrfToken,
  };
}

let session: Session;

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: testUser.email } });
  await prisma.$disconnect();
});

describe("Auth lifecycle", () => {
  it("registers a new user", async () => {
    const res = await request(app).post("/api/auth/register").send(testUser);
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    session = extractSession(res.headers["set-cookie"]);
  });

  it("rejects duplicate registration", async () => {
    const res = await request(app).post("/api/auth/register").send(testUser);
    expect(res.status).toBe(409);
  });

  it("logs in with correct credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: testUser.email,
      password: testUser.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it("rejects login with wrong password", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: testUser.email,
      password: "WrongPass1",
    });
    expect(res.status).toBe(401);
  });

  it("returns the current user with a valid access token", async () => {
    const loginRes = await request(app).post("/api/auth/login").send({
      email: testUser.email,
      password: testUser.password,
    });
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${loginRes.body.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(testUser.email);
  });

  it("rejects refresh without a valid CSRF token", async () => {
    const res = await request(app).post("/api/auth/refresh").set("Cookie", session.cookieHeader);
    // No X-CSRF-Token header sent at all — must be rejected.
    expect(res.status).toBe(401);
  });

  it("rotates the refresh token and rejects reuse of the old one", async () => {
    const refreshRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", session.cookieHeader)
      .set("X-CSRF-Token", session.csrfToken);
    expect(refreshRes.status).toBe(200);

    const newSession = extractSession(refreshRes.headers["set-cookie"]);
    expect(newSession.cookieHeader).not.toEqual(session.cookieHeader);

    // Reusing the OLD (now-revoked) refresh token must fail...
    const reuseRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", session.cookieHeader)
      .set("X-CSRF-Token", session.csrfToken);
    expect(reuseRes.status).toBe(401);

    // ...and must also invalidate the NEW token from the same family (theft response).
    const followUpRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", newSession.cookieHeader)
      .set("X-CSRF-Token", newSession.csrfToken);
    expect(followUpRes.status).toBe(401);
  });
});

