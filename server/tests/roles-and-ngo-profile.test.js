import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";

const donorEmail = "donor.roles-test@daanova.local";
const ngoEmail = "ngo.roles-test@daanova.local";
const password = "Secure123";
const registrationNumber = "DAANOVA-ROLE-TEST-001";

let donorAgent;
let ngoAgent;

function ensureTestDatabase() {
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const databaseName = databaseUrl.pathname.replace(/^\//, "");

  if (databaseName !== "daanova_test") {
    throw new Error(
      `Role tests require daanova_test, but received ${databaseName}`,
    );
  }
}

async function removeRoleTestUsers() {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [donorEmail, ngoEmail],
      },
    },
  });
}

describe("Role permissions and NGO profile onboarding", () => {
  beforeAll(async () => {
    ensureTestDatabase();
    await removeRoleTestUsers();

    await request(app).post("/api/auth/register/donor").send({
      fullName: "Role Test Donor",
      email: donorEmail,
      phone: "+91 90000 00101",
      city: "Delhi",
      state: "Delhi",
      password,
      confirmPassword: password,
    });

    await request(app).post("/api/auth/register/ngo").send({
      authorizedPersonName: "Role Test NGO Manager",
      email: ngoEmail,
      phone: "+91 90000 00102",
      password,
      confirmPassword: password,
    });

    donorAgent = request.agent(app);
    ngoAgent = request.agent(app);

    const donorLogin = await donorAgent.post("/api/auth/login").send({
      email: donorEmail,
      password,
    });
    const ngoLogin = await ngoAgent.post("/api/auth/login").send({
      email: ngoEmail,
      password,
    });

    expect(donorLogin.status).toBe(200);
    expect(ngoLogin.status).toBe(200);
  });

  it("blocks an unauthenticated request before checking its role", async () => {
    const response = await request(app).get("/api/ngo/profile");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Authentication required");
  });

  it("blocks a Donor from an NGO-only route", async () => {
    const response = await donorAgent.get("/api/ngo/profile");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe(
      "You do not have permission to perform this action",
    );
  });

  it("blocks a Donor from an Admin-only route", async () => {
    const response = await donorAgent.get("/api/admin/dashboard");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe(
      "You do not have permission to perform this action",
    );
  });

  it("blocks an NGO from an Admin-only route", async () => {
    const response = await ngoAgent.get("/api/admin/dashboard");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe(
      "You do not have permission to perform this action",
    );
  });

  it("allows an NGO to create a pending organization profile", async () => {
    const response = await ngoAgent.post("/api/ngo/profile").send({
      organizationName: "Role Test Foundation",
      registrationNumber,
      yearEstablished: 2018,
      category: "EDUCATION",
      description: "An organization used only for automated testing.",
      address: "101 Test Avenue",
      city: "Delhi",
      state: "Delhi",
      websiteUrl: "https://example.com/role-test-foundation",
    });

    expect(response.status).toBe(201);
    expect(response.body.data.ngoProfile).toMatchObject({
      organizationName: "Role Test Foundation",
      registrationNumber,
      category: "EDUCATION",
      verificationStatus: "PENDING",
    });
  });

  it("allows the NGO to retrieve only its own profile", async () => {
    const response = await ngoAgent.get("/api/ngo/profile");

    expect(response.status).toBe(200);
    expect(response.body.data.ngoProfile).toMatchObject({
      organizationName: "Role Test Foundation",
      registrationNumber,
      verificationStatus: "PENDING",
    });
  });

  it("rejects creation of a second profile for the same NGO account", async () => {
    const response = await ngoAgent.post("/api/ngo/profile").send({
      organizationName: "Duplicate Role Test Foundation",
      registrationNumber: "DAANOVA-ROLE-TEST-002",
      category: "HEALTHCARE",
      address: "202 Test Avenue",
      city: "Delhi",
      state: "Delhi",
    });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "This NGO account already has a profile",
    );
  });

  afterAll(async () => {
    await removeRoleTestUsers();
    await prisma.$disconnect();
  });
});
