import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";

const donorEmail = "donor.auth-test@daanova.local";
const ngoEmail = "ngo.auth-test@daanova.local";
const password = "Secure123";

function ensureTestDatabase() {
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const databaseName = databaseUrl.pathname.replace(/^\//, "");

  if (databaseName !== "daanova_test") {
    throw new Error(
      `Authentication tests require daanova_test, but received ${databaseName}`,
    );
  }
}

async function removeAuthenticationTestUsers() {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [donorEmail, ngoEmail],
      },
    },
  });
}

describe("Authentication API", () => {
  beforeAll(async () => {
    ensureTestDatabase();
    await removeAuthenticationTestUsers();
  });

  it("rejects invalid Donor registration data", async () => {
    const response = await request(app).post("/api/auth/register/donor").send({
      fullName: "",
      email: "not-an-email",
      phone: "abc",
      city: "",
      state: "D",
      password: "weak",
      confirmPassword: "different",
    });

    expect(response.status).toBe(400);
    expect(response.body.status).toBe("error");
    expect(response.body.message).toBe("Validation failed");
    expect(response.body.errors.length).toBeGreaterThan(0);
  });

  it("registers a Donor and stores a hashed password", async () => {
    const response = await request(app).post("/api/auth/register/donor").send({
      fullName: "Authentication Test Donor",
      email: donorEmail,
      phone: "+91 90000 00001",
      city: "Delhi",
      state: "Delhi",
      password,
      confirmPassword: password,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.donor).toMatchObject({
      name: "Authentication Test Donor",
      email: donorEmail,
      role: "DONOR",
      donorProfile: {
        city: "Delhi",
        state: "Delhi",
      },
    });
    expect(response.body.data.donor).not.toHaveProperty("passwordHash");

    const storedUser = await prisma.user.findUnique({
      where: { email: donorEmail },
      select: { passwordHash: true },
    });

    expect(storedUser.passwordHash).not.toBe(password);
    expect(storedUser.passwordHash).toHaveLength(60);
  });

  it("rejects registration when the email already exists", async () => {
    const response = await request(app).post("/api/auth/register/donor").send({
      fullName: "Duplicate Test Donor",
      email: donorEmail,
      phone: "+91 90000 00002",
      city: "Delhi",
      state: "Delhi",
      password,
      confirmPassword: password,
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      status: "error",
      message: "An account with this email already exists",
    });
  });

  it("registers an NGO account without creating its organization profile", async () => {
    const response = await request(app).post("/api/auth/register/ngo").send({
      authorizedPersonName: "Authentication Test NGO Manager",
      email: ngoEmail,
      phone: "+91 90000 00003",
      password,
      confirmPassword: password,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.ngo).toMatchObject({
      name: "Authentication Test NGO Manager",
      email: ngoEmail,
      role: "NGO",
    });

    const storedNgo = await prisma.user.findUnique({
      where: { email: ngoEmail },
      select: { ngoProfile: { select: { id: true } } },
    });

    expect(storedNgo.ngoProfile).toBeNull();
  });

  it("rejects an incorrect password without revealing which field is wrong", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: donorEmail,
      password: "Incorrect123",
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      status: "error",
      message: "Invalid email or password",
    });
  });

  it("rejects /me when no session cookie is supplied", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Authentication required");
  });

  it("creates a secure session, returns the current user, and revokes it on logout", async () => {
    const agent = request.agent(app);
    const loginResponse = await agent.post("/api/auth/login").send({
      email: donorEmail,
      password,
    });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.data.user).toMatchObject({
      email: donorEmail,
      role: "DONOR",
    });
    expect(loginResponse.body.data.user).not.toHaveProperty("passwordHash");
    expect(loginResponse.headers["set-cookie"][0]).toContain("session_token=");
    expect(loginResponse.headers["set-cookie"][0]).toContain("HttpOnly");

    const meResponse = await agent.get("/api/auth/me");

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.user.email).toBe(donorEmail);

    const logoutResponse = await agent.post("/api/auth/logout");

    expect(logoutResponse.status).toBe(200);
    expect(logoutResponse.body.message).toBe("Logout successful");

    const testUser = await prisma.user.findUnique({
      where: { email: donorEmail },
      select: {
        sessions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { revokedAt: true },
        },
      },
    });

    expect(testUser.sessions[0].revokedAt).toBeInstanceOf(Date);

    const loggedOutMeResponse = await agent.get("/api/auth/me");

    expect(loggedOutMeResponse.status).toBe(401);
  });

  afterAll(async () => {
    await removeAuthenticationTestUsers();
    await prisma.$disconnect();
  });
});
