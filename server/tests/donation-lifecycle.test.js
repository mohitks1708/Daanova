import { unlink } from "node:fs/promises";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import {
  createSessionExpiry,
  hashSessionToken,
} from "../src/utils/session-token.js";

const donorEmail = "donor.lifecycle-test@daanova.local";
const ngoEmail = "ngo.lifecycle-test@daanova.local";
const registrationNumber = "DAANOVA-LIFECYCLE-TEST-001";
const donorToken = "daanova-lifecycle-donor-session";
const ngoToken = "daanova-lifecycle-ngo-session";
const privateStorageRoot = path.resolve("storage/private");

let donor;
let ngo;
let requirementId;
let offerId;
let reportId;
let evidenceId;

function ensureTestDatabase() {
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const databaseName = databaseUrl.pathname.replace(/^\//, "");

  if (databaseName !== "daanova_test") {
    throw new Error(
      `Donation lifecycle tests require daanova_test, but received ${databaseName}`,
    );
  }
}

function authenticated(apiRequest, token) {
  return apiRequest.set("Cookie", `session_token=${token}`);
}

async function removeLifecycleFixtures() {
  const evidenceFiles = await prisma.impactEvidence.findMany({
    where: {
      impactReport: {
        offer: {
          donor: {
            email: donorEmail,
          },
        },
      },
    },
    select: {
      storageKey: true,
    },
  });

  await prisma.user.deleteMany({
    where: {
      email: {
        in: [donorEmail, ngoEmail],
      },
    },
  });

  await Promise.all(
    evidenceFiles.map(({ storageKey }) =>
      unlink(path.resolve(privateStorageRoot, storageKey)).catch(() => {}),
    ),
  );
}

async function createUserWithSession({ name, email, phone, role, token }) {
  return prisma.user.create({
    data: {
      name,
      email,
      phone,
      passwordHash: "$2b$12$automated.lifecycle.test.hash.placeholder000000000000000",
      role,
      sessions: {
        create: {
          tokenHash: hashSessionToken(token),
          expiresAt: createSessionExpiry(),
        },
      },
    },
  });
}

describe.sequential("Complete requirement, donation, and impact lifecycle", () => {
  beforeAll(async () => {
    ensureTestDatabase();
    await removeLifecycleFixtures();

    donor = await createUserWithSession({
      name: "Lifecycle Test Donor",
      email: donorEmail,
      phone: "+91 90000 00201",
      role: "DONOR",
      token: donorToken,
    });
    ngo = await createUserWithSession({
      name: "Lifecycle Test NGO Manager",
      email: ngoEmail,
      phone: "+91 90000 00202",
      role: "NGO",
      token: ngoToken,
    });

    await prisma.ngoProfile.create({
      data: {
        userId: ngo.id,
        organizationName: "Lifecycle Test Foundation",
        registrationNumber,
        category: "EDUCATION",
        description: "An approved NGO used only by the donation lifecycle tests.",
        address: "12 Integration Road",
        city: "Delhi",
        state: "Delhi",
        verificationStatus: "APPROVED",
        verifiedAt: new Date(),
      },
    });
  });

  it("validates requirement input before writing to the database", async () => {
    const response = await authenticated(
      request(app).post("/api/ngo/requirements").send({}),
      ngoToken,
    );

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });

  it("allows an approved NGO to create a donation requirement", async () => {
    const response = await authenticated(
      request(app).post("/api/ngo/requirements").send({
        title: "Notebooks for community students",
        category: "BOOKS",
        description: "We need notebooks for students attending our learning centre.",
        quantityNeeded: 20,
        unit: "notebooks",
        urgency: "HIGH",
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        deliveryAddress: "12 Integration Road, Learning Centre",
        city: "Delhi",
        state: "Delhi",
      }),
      ngoToken,
    );

    expect(response.status).toBe(201);
    expect(response.body.data.requirement).toMatchObject({
      title: "Notebooks for community students",
      quantityNeeded: 20,
      quantityFulfilled: 0,
      status: "OPEN",
    });
    requirementId = response.body.data.requirement.id;
  });

  it("shows the approved NGO requirement in public search and details", async () => {
    const listResponse = await request(app).get(
      "/api/requirements?category=BOOKS&search=community&city=Delhi",
    );
    const detailResponse = await request(app).get(
      `/api/requirements/${requirementId}`,
    );

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.requirements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: requirementId,
          progressPercentage: 0,
          ngo: expect.objectContaining({
            organizationName: "Lifecycle Test Foundation",
            verificationStatus: "APPROVED",
          }),
        }),
      ]),
    );
    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.requirement.id).toBe(requirementId);
  });

  it("publishes only safe verified NGO profile data and real platform statistics", async () => {
    const ngoProfile = await prisma.ngoProfile.findUnique({
      where: { userId: ngo.id },
      select: { id: true },
    });
    const listResponse = await request(app).get(
      "/api/ngos?search=Lifecycle&category=EDUCATION",
    );
    const detailResponse = await request(app).get(
      `/api/ngos/${ngoProfile.id}`,
    );
    const statsResponse = await request(app).get("/api/ngos/stats");

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.ngos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: ngoProfile.id,
          organizationName: "Lifecycle Test Foundation",
          verificationStatus: "APPROVED",
          activeRequirementsCount: 1,
        }),
      ]),
    );
    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.ngo).toMatchObject({
      id: ngoProfile.id,
      trustMetrics: expect.objectContaining({ totalRequirements: 1 }),
    });
    expect(detailResponse.body.data.ngo).not.toHaveProperty("address");
    expect(detailResponse.body.data.ngo).not.toHaveProperty(
      "registrationNumber",
    );
    expect(statsResponse.status).toBe(200);
    expect(statsResponse.body.data.stats).toEqual(
      expect.objectContaining({
        verifiedNgos: expect.any(Number),
        activeRequirements: expect.any(Number),
        completedDonations: expect.any(Number),
        publishedImpactReports: expect.any(Number),
      }),
    );
  });

  it("requires a pickup address when the NGO will collect the donation", async () => {
    const response = await authenticated(
      request(app).post("/api/donor/offers").send({
        requirementId,
        quantityOffered: 8,
        itemCondition: "NEW",
        itemDescription: "Eight new ruled notebooks",
        deliveryMethod: "NGO_PICKUP",
      }),
      donorToken,
    );

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "pickupAddress" }),
      ]),
    );
  });

  it("allows a Donor to offer items while hiding the private delivery address", async () => {
    const response = await authenticated(
      request(app).post("/api/donor/offers").send({
        requirementId,
        quantityOffered: 8,
        itemCondition: "NEW",
        itemDescription: "Eight new ruled notebooks",
        donorMessage: "Happy to support the learning centre.",
        deliveryMethod: "NGO_PICKUP",
        pickupAddress: "44 Donor Street, Delhi",
      }),
      donorToken,
    );

    expect(response.status).toBe(201);
    expect(response.body.data.offer).toMatchObject({
      quantityOffered: 8,
      status: "REQUESTED",
      pickupAddress: "44 Donor Street, Delhi",
    });
    expect(response.body.data.offer.requirement).not.toHaveProperty(
      "deliveryAddress",
    );
    offerId = response.body.data.offer.id;
  });

  it("lets the owning NGO see and accept the requested offer", async () => {
    const listResponse = await authenticated(
      request(app).get(`/api/ngo/offers?requirementId=${requirementId}`),
      ngoToken,
    );
    const acceptResponse = await authenticated(
      request(app)
        .patch(`/api/ngo/offers/${offerId}/accept`)
        .send({ remarks: "Please keep the notebooks ready for collection." }),
      ngoToken,
    );

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.offers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: offerId, donorId: donor.id }),
      ]),
    );
    expect(acceptResponse.status).toBe(200);
    expect(acceptResponse.body.data.offer.status).toBe("ACCEPTED");

    const requirement = await prisma.donationRequirement.findUnique({
      where: { id: requirementId },
    });
    expect(requirement.status).toBe("IN_PROGRESS");
  });

  it("reveals delivery information after acceptance and notifies the Donor", async () => {
    const offerResponse = await authenticated(
      request(app).get(`/api/donor/offers/${offerId}`),
      donorToken,
    );
    const searchedOffersResponse = await authenticated(
      request(app).get(
        "/api/donor/offers?search=Lifecycle&sort=OLDEST&status=ACCEPTED",
      ),
      donorToken,
    );
    const notificationsResponse = await authenticated(
      request(app).get("/api/notifications?limit=20"),
      donorToken,
    );

    expect(offerResponse.status).toBe(200);
    expect(offerResponse.body.data.offer.requirement.deliveryAddress).toBe(
      "12 Integration Road, Learning Centre",
    );
    expect(searchedOffersResponse.status).toBe(200);
    expect(searchedOffersResponse.body.data.offers).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: offerId })]),
    );
    expect(notificationsResponse.body.data.notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "DONATION_STATUS_UPDATED",
          title: "Donation offer accepted",
        }),
      ]),
    );
  });

  it("enforces the offer transition order", async () => {
    const prematureReceived = await authenticated(
      request(app).patch(`/api/ngo/offers/${offerId}/received`),
      ngoToken,
    );
    expect(prematureReceived.status).toBe(409);

    const inProgress = await authenticated(
      request(app).patch(`/api/ngo/offers/${offerId}/in-progress`),
      ngoToken,
    );
    expect(inProgress.status).toBe(200);
    expect(inProgress.body.data.offer.status).toBe("IN_PROGRESS");

    const received = await authenticated(
      request(app).patch(`/api/ngo/offers/${offerId}/received`),
      ngoToken,
    );
    expect(received.status).toBe(200);
    expect(received.body.data.offer.status).toBe("RECEIVED");

    const requirement = await prisma.donationRequirement.findUnique({
      where: { id: requirementId },
    });
    expect(requirement).toMatchObject({
      quantityFulfilled: 8,
      status: "IN_PROGRESS",
    });
  });

  it("creates an impact-report draft only after the donation is received", async () => {
    const response = await authenticated(
      request(app).post(`/api/ngo/offers/${offerId}/impact-report`).send({
        usageTitle: "Notebooks distributed at the learning centre",
        usageSummary:
          "The donated notebooks were distributed to students during the weekly learning programme.",
        usageLocation: "Daanova Community Learning Centre, Delhi",
        beneficiaryDetails: "Students from classes six through eight",
        beneficiariesCount: 8,
        usedAt: new Date().toISOString(),
      }),
      ngoToken,
    );

    expect(response.status).toBe(201);
    expect(response.body.data.report.status).toBe("DRAFT");
    reportId = response.body.data.report.id;
  });

  it("keeps draft reports private and refuses publication without evidence", async () => {
    const donorResponse = await authenticated(
      request(app).get(`/api/donor/offers/${offerId}/impact-report`),
      donorToken,
    );
    const publishResponse = await authenticated(
      request(app).patch(`/api/ngo/impact-reports/${reportId}/publish`),
      ngoToken,
    );

    expect(donorResponse.status).toBe(404);
    expect(publishResponse.status).toBe(409);
    expect(publishResponse.body.message).toBe(
      "Upload at least one evidence file before publication",
    );
  });

  it("uploads private evidence and lets the owning NGO retrieve it", async () => {
    const evidenceBytes = Buffer.from(
      "89504e470d0a1a0a0000000d49484452",
      "hex",
    );
    const uploadResponse = await authenticated(
      request(app)
        .post(`/api/ngo/impact-reports/${reportId}/evidence`)
        .field("evidenceType", "PHOTO")
        .attach("evidence", evidenceBytes, {
          filename: "distribution-proof.png",
          contentType: "image/png",
        }),
      ngoToken,
    );

    expect(uploadResponse.status).toBe(201);
    expect(uploadResponse.body.data.evidence).toMatchObject({
      evidenceType: "PHOTO",
      originalFileName: "distribution-proof.png",
      mimeType: "image/png",
    });
    evidenceId = uploadResponse.body.data.evidence.id;

    const fileResponse = await authenticated(
      request(app).get(`/api/impact-evidence/${evidenceId}/file`),
      ngoToken,
    );
    expect(fileResponse.status).toBe(200);
    expect(fileResponse.headers["content-type"]).toContain("image/png");
  });

  it("publishes the impact report, completes the offer, and notifies the Donor", async () => {
    const response = await authenticated(
      request(app).patch(`/api/ngo/impact-reports/${reportId}/publish`),
      ngoToken,
    );

    expect(response.status).toBe(200);
    expect(response.body.data.report).toMatchObject({
      id: reportId,
      status: "PUBLISHED",
    });
    expect(response.body.data.report.publishedAt).toBeTruthy();

    const offer = await prisma.donationOffer.findUnique({
      where: { id: offerId },
    });
    expect(offer.status).toBe("COMPLETED");

    const notification = await prisma.notification.findFirst({
      where: {
        userId: donor.id,
        type: "IMPACT_REPORT_PUBLISHED",
      },
    });
    expect(notification).toMatchObject({
      title: "See how your donation was used",
      relatedNgoId: expect.any(String),
    });
    expect(notification.message).toContain(
      "Daanova Community Learning Centre, Delhi",
    );
  });

  it("allows the Donor to view the published report and its evidence", async () => {
    const reportResponse = await authenticated(
      request(app).get(`/api/donor/offers/${offerId}/impact-report`),
      donorToken,
    );
    const fileResponse = await authenticated(
      request(app).get(`/api/impact-evidence/${evidenceId}/file`),
      donorToken,
    );

    expect(reportResponse.status).toBe(200);
    expect(reportResponse.body.data.report).toMatchObject({
      id: reportId,
      status: "PUBLISHED",
      usageLocation: "Daanova Community Learning Centre, Delhi",
    });
    expect(reportResponse.body.data.report.evidence).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: evidenceId })]),
    );
    expect(fileResponse.status).toBe(200);
  });

  it("prevents editing a published report", async () => {
    const response = await authenticated(
      request(app)
        .patch(`/api/ngo/impact-reports/${reportId}`)
        .send({ usageTitle: "A changed published title" }),
      ngoToken,
    );

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "A published impact report cannot be edited",
    );
  });

  afterAll(async () => {
    await removeLifecycleFixtures();
    await prisma.$disconnect();
  });
});
