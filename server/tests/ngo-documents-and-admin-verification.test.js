import { unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";
import { hashPassword } from "../src/utils/password.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const privateStorageRoot = path.resolve(currentDirectory, "../storage/private");

const password = "Secure123";
const adminEmail = "admin.ngo-verification-test@daanova.local";
const approvedNgoEmail = "ngo.approval-flow-test@daanova.local";
const rejectedNgoEmail = "ngo.rejection-flow-test@daanova.local";
const testEmails = [adminEmail, approvedNgoEmail, rejectedNgoEmail];

let adminAgent;
let approvedNgoAgent;
let rejectedNgoAgent;
let approvedNgoId;
let rejectedNgoId;
let registrationDocumentId;
let addressDocumentId;
let rejectedDocumentId;

function ensureTestDatabase() {
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const databaseName = databaseUrl.pathname.replace(/^\//, "");

  if (databaseName !== "daanova_test") {
    throw new Error(
      `NGO verification tests require daanova_test, but received ${databaseName}`,
    );
  }
}

async function removeUploadedFiles() {
  const documents = await prisma.ngoDocument.findMany({
    where: {
      ngo: {
        user: {
          email: { in: [approvedNgoEmail, rejectedNgoEmail] },
        },
      },
    },
    select: { storageKey: true },
  });

  await Promise.all(
    documents.map(({ storageKey }) =>
      unlink(path.resolve(privateStorageRoot, storageKey)).catch(() => {}),
    ),
  );
}

async function removeTestRecords() {
  await removeUploadedFiles();

  const users = await prisma.user.findMany({
    where: { email: { in: testEmails } },
    select: { id: true },
  });
  const userIds = users.map(({ id }) => id);

  if (userIds.length > 0) {
    await prisma.adminActionLog.deleteMany({
      where: { adminId: { in: userIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
}

async function registerNgo(agent, { name, email, phone }) {
  const registration = await agent.post("/api/auth/register/ngo").send({
    authorizedPersonName: name,
    email,
    phone,
    password,
    confirmPassword: password,
  });
  expect(registration.status).toBe(201);

  const login = await agent.post("/api/auth/login").send({ email, password });
  expect(login.status).toBe(200);
}

async function createNgoProfile(agent, details) {
  const response = await agent.post("/api/ngo/profile").send(details);
  expect(response.status).toBe(201);
  return response.body.data.ngoProfile.id;
}

describe.sequential("NGO documents and Admin verification", () => {
  beforeAll(async () => {
    ensureTestDatabase();
    await removeTestRecords();

    await prisma.user.create({
      data: {
        name: "Verification Test Admin",
        email: adminEmail,
        phone: "+91 90000 00301",
        passwordHash: await hashPassword(password),
        role: "ADMIN",
      },
    });

    adminAgent = request.agent(app);
    approvedNgoAgent = request.agent(app);
    rejectedNgoAgent = request.agent(app);

    const adminLogin = await adminAgent
      .post("/api/auth/login")
      .send({ email: adminEmail, password });
    expect(adminLogin.status).toBe(200);

    await registerNgo(approvedNgoAgent, {
      name: "Approval Flow Manager",
      email: approvedNgoEmail,
      phone: "+91 90000 00302",
    });
    await registerNgo(rejectedNgoAgent, {
      name: "Rejection Flow Manager",
      email: rejectedNgoEmail,
      phone: "+91 90000 00303",
    });

    approvedNgoId = await createNgoProfile(approvedNgoAgent, {
      organizationName: "Approval Flow Foundation",
      registrationNumber: "DAANOVA-DOC-APPROVE-001",
      category: "EDUCATION",
      address: "301 Verification Avenue",
      city: "Delhi",
      state: "Delhi",
    });
    rejectedNgoId = await createNgoProfile(rejectedNgoAgent, {
      organizationName: "Rejection Flow Foundation",
      registrationNumber: "DAANOVA-DOC-REJECT-001",
      category: "HEALTHCARE",
      address: "302 Verification Avenue",
      city: "Delhi",
      state: "Delhi",
    });
  });

  it("requires authentication and the NGO role for document uploads", async () => {
    const unauthenticated = await request(app)
      .post("/api/ngo/documents")
      .field("documentType", "REGISTRATION_CERTIFICATE")
      .attach("document", Buffer.from("test"), {
        filename: "certificate.pdf",
        contentType: "application/pdf",
      });
    expect(unauthenticated.status).toBe(401);

    const adminUpload = await adminAgent
      .post("/api/ngo/documents")
      .field("documentType", "REGISTRATION_CERTIFICATE")
      .attach("document", Buffer.from("test"), {
        filename: "certificate.pdf",
        contentType: "application/pdf",
      });
    expect(adminUpload.status).toBe(403);
  });

  it("rejects missing files and unsupported document types", async () => {
    const missingFile = await approvedNgoAgent
      .post("/api/ngo/documents")
      .field("documentType", "REGISTRATION_CERTIFICATE");
    expect(missingFile.status).toBe(400);
    expect(missingFile.body.message).toBe("Select a document to upload");

    const unsupportedFile = await approvedNgoAgent
      .post("/api/ngo/documents")
      .field("documentType", "REGISTRATION_CERTIFICATE")
      .attach("document", Buffer.from("plain text is not accepted"), {
        filename: "certificate.txt",
        contentType: "text/plain",
      });
    expect(unsupportedFile.status).toBe(400);
    expect(unsupportedFile.body.message).toBe(
      "Only PDF, JPEG, and PNG documents are allowed",
    );
  });

  it("uploads and lists valid private NGO documents", async () => {
    const registrationUpload = await approvedNgoAgent
      .post("/api/ngo/documents")
      .field("documentType", "REGISTRATION_CERTIFICATE")
      .attach("document", Buffer.from("%PDF-1.4 registration test"), {
        filename: "registration.pdf",
        contentType: "application/pdf",
      });
    expect(registrationUpload.status).toBe(201);
    expect(registrationUpload.body.data.ngoDocument).toMatchObject({
      documentType: "REGISTRATION_CERTIFICATE",
      originalFileName: "registration.pdf",
      mimeType: "application/pdf",
      reviewStatus: "PENDING",
    });
    registrationDocumentId = registrationUpload.body.data.ngoDocument.id;

    const addressUpload = await approvedNgoAgent
      .post("/api/ngo/documents")
      .field("documentType", "ADDRESS_PROOF")
      .attach(
        "document",
        Buffer.concat([
          Buffer.from("89504e470d0a1a0a", "hex"),
          Buffer.from("png address proof test"),
        ]),
        {
          filename: "address.png",
          contentType: "image/png",
        },
      );
    expect(addressUpload.status).toBe(201);
    addressDocumentId = addressUpload.body.data.ngoDocument.id;

    const list = await approvedNgoAgent.get("/api/ngo/documents");
    expect(list.status).toBe(200);
    expect(list.body.data.ngoDocuments).toHaveLength(2);
  });

  it("prevents an NGO from using Admin verification routes", async () => {
    const response = await approvedNgoAgent.get(
      `/api/admin/ngos/${approvedNgoId}`,
    );
    expect(response.status).toBe(403);
  });

  it("enforces final approval rules before verifying an NGO", async () => {
    const pendingDocuments = await adminAgent.patch(
      `/api/admin/ngos/${approvedNgoId}/approve`,
    );
    expect(pendingDocuments.status).toBe(409);
    expect(pendingDocuments.body.message).toBe(
      "An approved registration certificate is required",
    );

    const approvedRegistration = await adminAgent.patch(
      `/api/admin/ngos/${approvedNgoId}/documents/${registrationDocumentId}/approve`,
    );
    expect(approvedRegistration.status).toBe(200);
    expect(
      approvedRegistration.body.data.ngoDocument.reviewStatus,
    ).toBe("APPROVED");

    const onePendingDocument = await adminAgent.patch(
      `/api/admin/ngos/${approvedNgoId}/approve`,
    );
    expect(onePendingDocument.status).toBe(409);
    expect(onePendingDocument.body.message).toBe(
      "Every uploaded NGO document must be approved first",
    );
  });

  it("lets an Admin securely view and approve the remaining document", async () => {
    const file = await adminAgent.get(
      `/api/admin/ngos/${approvedNgoId}/documents/${addressDocumentId}/file`,
    );
    expect(file.status).toBe(200);
    expect(file.headers["content-type"]).toContain("image/png");
    expect(file.headers["content-disposition"]).toContain("address.png");

    const approval = await adminAgent.patch(
      `/api/admin/ngos/${approvedNgoId}/documents/${addressDocumentId}/approve`,
    );
    expect(approval.status).toBe(200);
    expect(approval.body.data.ngoDocument.reviewStatus).toBe("APPROVED");
  });

  it("approves the eligible NGO and creates its notification and audit log", async () => {
    const response = await adminAgent.patch(
      `/api/admin/ngos/${approvedNgoId}/approve`,
    );
    expect(response.status).toBe(200);
    expect(response.body.data.ngo).toMatchObject({
      id: approvedNgoId,
      verificationStatus: "APPROVED",
      verificationRemarks: null,
    });
    expect(response.body.data.ngo.verifiedAt).toBeTruthy();

    const notification = await prisma.notification.findFirst({
      where: {
        relatedNgoId: approvedNgoId,
        type: "NGO_VERIFICATION_APPROVED",
      },
    });
    expect(notification).toMatchObject({
      title: "NGO verification approved",
      isRead: false,
    });

    const actions = await prisma.adminActionLog.findMany({
      where: {
        OR: [
          { targetId: registrationDocumentId },
          { targetId: addressDocumentId },
          { targetId: approvedNgoId },
        ],
      },
    });
    expect(actions.map(({ action }) => action)).toEqual(
      expect.arrayContaining([
        "DOCUMENT_APPROVED",
        "NGO_APPROVED",
      ]),
    );
  });

  it("suspends and restores an approved NGO with audit records and notifications", async () => {
    const invalidSuspension = await adminAgent
      .patch(`/api/admin/ngos/${approvedNgoId}/suspend`)
      .send({ remarks: "bad" });
    expect(invalidSuspension.status).toBe(400);

    const suspension = await adminAgent
      .patch(`/api/admin/ngos/${approvedNgoId}/suspend`)
      .send({ remarks: "Verification requires a time-sensitive compliance review." });
    expect(suspension.status).toBe(200);
    expect(suspension.body.data.ngo.verificationStatus).toBe("SUSPENDED");

    const [activeSessions, suspensionAction, suspensionNotification] =
      await Promise.all([
        prisma.session.count({
          where: {
            user: { email: approvedNgoEmail },
            revokedAt: null,
          },
        }),
        prisma.adminActionLog.findFirst({
          where: { targetId: approvedNgoId, action: "NGO_SUSPENDED" },
        }),
        prisma.notification.findFirst({
          where: {
            relatedNgoId: approvedNgoId,
            type: "NGO_VERIFICATION_SUSPENDED",
          },
        }),
      ]);
    expect(activeSessions).toBe(0);
    expect(suspensionAction?.reason).toContain("compliance review");
    expect(suspensionNotification?.message).toContain("compliance review");

    const restoration = await adminAgent
      .patch(`/api/admin/ngos/${approvedNgoId}/restore`)
      .send({ remarks: "Compliance review completed and records were confirmed." });
    expect(restoration.status).toBe(200);
    expect(restoration.body.data.ngo.verificationStatus).toBe("APPROVED");

    const restoreAction = await prisma.adminActionLog.findFirst({
      where: {
        targetId: approvedNgoId,
        action: "NGO_APPROVED",
        reason: { startsWith: "Verification restored:" },
      },
    });
    expect(restoreAction?.reason).toContain("records were confirmed");
  });

  it("rejects a document only with valid remarks and records the decision", async () => {
    const upload = await rejectedNgoAgent
      .post("/api/ngo/documents")
      .field("documentType", "REGISTRATION_CERTIFICATE")
      .attach("document", Buffer.from("%PDF-1.4 rejected test"), {
        filename: "unclear-registration.pdf",
        contentType: "application/pdf",
      });
    expect(upload.status).toBe(201);
    rejectedDocumentId = upload.body.data.ngoDocument.id;

    const invalidRemarks = await adminAgent
      .patch(
        `/api/admin/ngos/${rejectedNgoId}/documents/${rejectedDocumentId}/reject`,
      )
      .send({ remarks: "bad" });
    expect(invalidRemarks.status).toBe(400);

    const rejection = await adminAgent
      .patch(
        `/api/admin/ngos/${rejectedNgoId}/documents/${rejectedDocumentId}/reject`,
      )
      .send({ remarks: "The registration number is not readable." });
    expect(rejection.status).toBe(200);
    expect(rejection.body.data.ngoDocument).toMatchObject({
      reviewStatus: "REJECTED",
      reviewRemarks: "The registration number is not readable.",
    });

    const action = await prisma.adminActionLog.findFirst({
      where: { targetId: rejectedDocumentId, action: "DOCUMENT_REJECTED" },
    });
    expect(action?.reason).toBe("The registration number is not readable.");
  });

  it("rejects the NGO and creates the rejection notification and audit log", async () => {
    const response = await adminAgent
      .patch(`/api/admin/ngos/${rejectedNgoId}/reject`)
      .send({ remarks: "Submitted verification evidence is insufficient." });
    expect(response.status).toBe(200);
    expect(response.body.data.ngo).toMatchObject({
      id: rejectedNgoId,
      verificationStatus: "REJECTED",
      verificationRemarks: "Submitted verification evidence is insufficient.",
    });

    const [notification, action] = await Promise.all([
      prisma.notification.findFirst({
        where: {
          relatedNgoId: rejectedNgoId,
          type: "NGO_VERIFICATION_REJECTED",
        },
      }),
      prisma.adminActionLog.findFirst({
        where: { targetId: rejectedNgoId, action: "NGO_REJECTED" },
      }),
    ]);
    expect(notification?.message).toContain(
      "Submitted verification evidence is insufficient.",
    );
    expect(action?.reason).toBe(
      "Submitted verification evidence is insufficient.",
    );
  });

  afterAll(async () => {
    await removeTestRecords();
    await prisma.$disconnect();
  });
});
