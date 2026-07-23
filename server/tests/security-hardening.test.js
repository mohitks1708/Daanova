import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app.js";

const allowedOrigin = "http://localhost:5173";
const disallowedOrigin = "https://attacker.example";

function ensureTestDatabase() {
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const databaseName = databaseUrl.pathname.replace(/^\//, "");

  if (databaseName !== "daanova_test") {
    throw new Error(
      `Security tests require daanova_test, but received ${databaseName}`,
    );
  }
}

describe("Security hardening", () => {
  it("uses security headers without exposing Express", async () => {
    ensureTestDatabase();

    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.headers).not.toHaveProperty("x-powered-by");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBeDefined();
    expect(response.headers["content-security-policy"]).toBeDefined();
    expect(response.headers["referrer-policy"]).toBeDefined();
  });

  it("allows the configured frontend origin to read credentialed responses", async () => {
    const response = await request(app)
      .get("/health")
      .set("Origin", allowedOrigin);

    expect(response.status).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe(allowedOrigin);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
    expect(response.headers.vary).toContain("Origin");
  });

  it("rejects an origin that is not in the CORS allowlist", async () => {
    const response = await request(app)
      .get("/health")
      .set("Origin", disallowedOrigin);

    expect(response.status).toBe(403);
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    expect(response.body).toEqual({
      status: "error",
      message: "Origin is not allowed",
    });
  });

  it("rejects an unsafe cross-origin request before processing it", async () => {
    const response = await request(app)
      .post("/api/auth/register/donor")
      .set("Origin", disallowedOrigin)
      .send({
        fullName: "This must never be registered",
        email: "must-not-register@security-test.local",
        phone: "+91 90000 00999",
        city: "Delhi",
        state: "Delhi",
        password: "Secure123",
        confirmPassword: "Secure123",
      });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      status: "error",
      message: "Origin is not allowed",
    });
  });

  it("returns a JSON 413 response when the request body exceeds 100 KB", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", allowedOrigin)
      .set("Content-Type", "application/json")
      .send({
        email: "oversized@security-test.local",
        password: "A".repeat(110 * 1024),
      });

    expect(response.status).toBe(413);
    expect(response.type).toMatch(/json/);
    expect(response.body).toEqual({
      status: "error",
      message: "Request body is too large",
    });
  });

  it("prevents caching and exposes rate-limit information on private API responses", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.headers["cache-control"]).toContain("no-store");
    expect(response.headers.ratelimit).toBeDefined();
    expect(response.headers["ratelimit-policy"]).toBeDefined();
  });
});
