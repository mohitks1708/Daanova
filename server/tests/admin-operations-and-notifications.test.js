import bcrypt from "bcrypt";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import {
  AccountStatus,
  AdminActionType,
  DonationDeliveryMethod,
  DonationItemCondition,
  DonationOfferStatus,
  NgoCategory,
  NgoVerificationStatus,
  NotificationType,
  RequirementCategory,
  RequirementStatus,
  RequirementUrgency,
  UserRole,
} from "../src/generated/prisma/enums.ts";
import prisma from "../src/lib/prisma.js";

const adminEmail = "admin.operations-test@daanova.local";
const donorEmail = "donor.operations-test@daanova.local";
const ngoEmail = "ngo.operations-test@daanova.local";
const password = "Secure123";

let adminAgent;
let donorAgent;
let adminUser;
let donorUser;
let ngoUser;
let ngoProfile;
let requirement;

function ensureTestDatabase() {
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const databaseName = databaseUrl.pathname.replace(/^\//, "");

  if (databaseName !== "daanova_test") {
    throw new Error(
      `Admin Operations tests require daanova_test, but received ${databaseName}`,
    );
  }
}

async function removeFixtures() {
  const users = await prisma.user.findMany({
    where: { email: { in: [adminEmail, donorEmail, ngoEmail] } },
    select: { id: true },
  });
  const userIds = users.map(({ id }) => id);

  if (userIds.length === 0) return;

  await prisma.adminActionLog.deleteMany({
    where: { adminId: { in: userIds } },
  });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
}

async function login(email) {
  const agent = request.agent(app);
  const response = await agent.post("/api/auth/login").send({ email, password });
  expect(response.status).toBe(200);
  return agent;
}

describe.sequential("Admin Operations and Notifications APIs", () => {
  beforeAll(async () => {
    ensureTestDatabase();
    await removeFixtures();

    const passwordHash = await bcrypt.hash(password, 10);
    [adminUser, donorUser, ngoUser] = await prisma.$transaction([
      prisma.user.create({
        data: {
          name: "Operations Test Admin",
          email: adminEmail,
          phone: "+91 90000 00101",
          passwordHash,
          role: UserRole.ADMIN,
        },
      }),
      prisma.user.create({
        data: {
          name: "Operations Test Donor",
          email: donorEmail,
          phone: "+91 90000 00102",
          passwordHash,
          role: UserRole.DONOR,
          donorProfile: {
            create: { city: "Pune", state: "Maharashtra" },
          },
        },
      }),
      prisma.user.create({
        data: {
          name: "Operations Test NGO Manager",
          email: ngoEmail,
          phone: "+91 90000 00103",
          passwordHash,
          role: UserRole.NGO,
        },
      }),
    ]);

    ngoProfile = await prisma.ngoProfile.create({
      data: {
        userId: ngoUser.id,
        organizationName: "Operations Test Foundation",
        registrationNumber: "OPS-TEST-REG-001",
        category: NgoCategory.EDUCATION,
        description: "Fixture used by the Admin Operations integration tests.",
        address: "10 Test Avenue",
        city: "Pune",
        state: "Maharashtra",
        verificationStatus: NgoVerificationStatus.APPROVED,
        verifiedById: adminUser.id,
        verifiedAt: new Date(),
      },
    });

    requirement = await prisma.donationRequirement.create({
      data: {
        ngoId: ngoProfile.id,
        title: "Operations Test School Books",
        category: RequirementCategory.BOOKS,
        description: "Books created only for Admin Operations testing.",
        quantityNeeded: 40,
        unit: "books",
        urgency: RequirementUrgency.HIGH,
        deliveryAddress: "10 Test Avenue",
        city: "Pune",
        state: "Maharashtra",
      },
    });

    await prisma.notification.createMany({
      data: [
        {
          userId: donorUser.id,
          type: NotificationType.SYSTEM,
          title: "First operations test notification",
          message: "This notification belongs to the test donor.",
        },
        {
          userId: ngoUser.id,
          type: NotificationType.SYSTEM,
          title: "Private NGO notification",
          message: "The test donor must not be able to read this notification.",
          relatedNgoId: ngoProfile.id,
        },
      ],
    });

    adminAgent = await login(adminEmail);
    donorAgent = await login(donorEmail);
  });

  afterAll(async () => {
    await removeFixtures();
  });

  it("lets an Admin view dashboard statistics and filtered user details", async () => {
    const dashboardResponse = await adminAgent.get("/api/admin/dashboard");
    expect(dashboardResponse.status).toBe(200);
    expect(dashboardResponse.body.data.dashboard.users).toMatchObject({
      donors: expect.any(Number),
      ngos: expect.any(Number),
      admins: expect.any(Number),
    });

    const listResponse = await adminAgent
      .get("/api/admin/users")
      .query({ role: "DONOR", search: "operations-test", page: 1, limit: 10 });
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.users).toHaveLength(1);
    expect(listResponse.body.data.users[0]).toMatchObject({
      id: donorUser.id,
      email: donorEmail,
      role: UserRole.DONOR,
      accountStatus: AccountStatus.ACTIVE,
    });

    const detailResponse = await adminAgent.get(
      `/api/admin/users/${donorUser.id}`,
    );
    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.user.donorProfile).toMatchObject({
      city: "Pune",
      state: "Maharashtra",
    });
    expect(detailResponse.body.data.user).not.toHaveProperty("passwordHash");
  });

  it("suspends a user, revokes sessions, records an audit log, and notifies them", async () => {
    const response = await adminAgent
      .patch(`/api/admin/users/${donorUser.id}/suspend`)
      .send({ reason: "Repeated policy violations during operations testing" });

    expect(response.status).toBe(200);
    expect(response.body.data.user.accountStatus).toBe(AccountStatus.SUSPENDED);

    const [storedUser, activeSessions, action, notification] = await Promise.all([
      prisma.user.findUnique({ where: { id: donorUser.id } }),
      prisma.session.count({ where: { userId: donorUser.id, revokedAt: null } }),
      prisma.adminActionLog.findFirst({
        where: {
          adminId: adminUser.id,
          targetId: donorUser.id,
          action: AdminActionType.USER_SUSPENDED,
        },
      }),
      prisma.notification.findFirst({
        where: { userId: donorUser.id, title: "Daanova account suspended" },
      }),
    ]);
    expect(storedUser.accountStatus).toBe(AccountStatus.SUSPENDED);
    expect(activeSessions).toBe(0);
    expect(action.reason).toContain("policy violations");
    expect(notification.message).toContain("policy violations");
  });

  it("reactivates the suspended user and creates matching audit and notification records", async () => {
    const response = await adminAgent
      .patch(`/api/admin/users/${donorUser.id}/reactivate`)
      .send({ reason: "Account review completed successfully" });

    expect(response.status).toBe(200);
    expect(response.body.data.user.accountStatus).toBe(AccountStatus.ACTIVE);

    const action = await prisma.adminActionLog.findFirst({
      where: {
        adminId: adminUser.id,
        targetId: donorUser.id,
        action: AdminActionType.USER_REACTIVATED,
      },
    });
    const notification = await prisma.notification.findFirst({
      where: { userId: donorUser.id, title: "Daanova account reactivated" },
    });
    expect(action.reason).toBe("Account review completed successfully");
    expect(notification).not.toBeNull();

    donorAgent = await login(donorEmail);
  });

  it("lists only the signed-in user's notifications and supports read operations", async () => {
    const listResponse = await donorAgent
      .get("/api/notifications")
      .query({ unreadOnly: true, page: 1, limit: 20 });
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.unreadCount).toBeGreaterThanOrEqual(3);
    expect(
      listResponse.body.data.notifications.some(
        ({ title }) => title === "Private NGO notification",
      ),
    ).toBe(false);

    const notification = listResponse.body.data.notifications.find(
      ({ title }) => title === "First operations test notification",
    );
    const readResponse = await donorAgent.patch(
      `/api/notifications/${notification.id}/read`,
    );
    expect(readResponse.status).toBe(200);
    expect(readResponse.body.data.notification.isRead).toBe(true);
    expect(readResponse.body.data.notification.readAt).not.toBeNull();

    const ngoNotification = await prisma.notification.findFirst({
      where: { userId: ngoUser.id, title: "Private NGO notification" },
    });
    const forbiddenReadResponse = await donorAgent.patch(
      `/api/notifications/${ngoNotification.id}/read`,
    );
    expect(forbiddenReadResponse.status).toBe(404);

    const readAllResponse = await donorAgent.patch("/api/notifications/read-all");
    expect(readAllResponse.status).toBe(200);
    expect(readAllResponse.body.data.updatedCount).toBeGreaterThanOrEqual(1);
    expect(
      await prisma.notification.count({
        where: { userId: donorUser.id, isRead: false },
      }),
    ).toBe(0);
  });

  it("lists requirement oversight details and closes an active requirement", async () => {
    const [pendingOffer, ongoingOffer] = await prisma.$transaction([
      prisma.donationOffer.create({
        data: {
          requirementId: requirement.id,
          donorId: donorUser.id,
          quantityOffered: 4,
          itemCondition: DonationItemCondition.NEW,
          itemDescription: "Pending books for Admin closure testing",
          deliveryMethod: DonationDeliveryMethod.DONOR_DROP_OFF,
        },
      }),
      prisma.donationOffer.create({
        data: {
          requirementId: requirement.id,
          donorId: donorUser.id,
          quantityOffered: 6,
          itemCondition: DonationItemCondition.NEW,
          itemDescription: "Accepted books that must remain active",
          deliveryMethod: DonationDeliveryMethod.DONOR_DROP_OFF,
          status: DonationOfferStatus.ACCEPTED,
          acceptedAt: new Date(),
        },
      }),
    ]);
    const listResponse = await adminAgent.get("/api/admin/requirements").query({
      status: RequirementStatus.OPEN,
      category: RequirementCategory.BOOKS,
      search: "Operations Test",
      page: 1,
      limit: 10,
    });
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data.requirements).toHaveLength(1);
    expect(listResponse.body.data.requirements[0].id).toBe(requirement.id);

    const detailResponse = await adminAgent.get(
      `/api/admin/requirements/${requirement.id}`,
    );
    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.requirement.ngo.organizationName).toBe(
      "Operations Test Foundation",
    );

    const closeResponse = await adminAgent
      .patch(`/api/admin/requirements/${requirement.id}/close`)
      .send({ reason: "Requirement is no longer appropriate for the platform" });
    expect(closeResponse.status).toBe(200);
    expect(closeResponse.body.data.requirement.status).toBe(
      RequirementStatus.CLOSED,
    );
    expect(closeResponse.body.data.requirement).toMatchObject({
      pendingOffersCancelled: 1,
      ongoingOffersPreserved: 1,
    });

    const [action, notification, storedPending, storedOngoing, donorNotice] = await Promise.all([
      prisma.adminActionLog.findFirst({
        where: {
          adminId: adminUser.id,
          targetId: requirement.id,
          action: AdminActionType.REQUIREMENT_CLOSED,
        },
      }),
      prisma.notification.findFirst({
        where: {
          userId: ngoUser.id,
          relatedNgoId: ngoProfile.id,
          title: "Donation requirement closed by Admin",
        },
      }),
      prisma.donationOffer.findUnique({ where: { id: pendingOffer.id } }),
      prisma.donationOffer.findUnique({ where: { id: ongoingOffer.id } }),
      prisma.notification.findFirst({
        where: {
          userId: donorUser.id,
          title: "Donation requirement closed",
        },
      }),
    ]);
    expect(action.reason).toContain("no longer appropriate");
    expect(notification.message).toContain(requirement.title);
    expect(storedPending.status).toBe(DonationOfferStatus.CANCELLED);
    expect(storedOngoing.status).toBe(DonationOfferStatus.ACCEPTED);
    expect(donorNotice?.message).toContain(requirement.title);
  });

  it("rejects invalid state transitions and prevents an Admin suspending themself", async () => {
    const closeAgainResponse = await adminAgent
      .patch(`/api/admin/requirements/${requirement.id}/close`)
      .send({ reason: "Attempting to close an already closed requirement" });
    expect(closeAgainResponse.status).toBe(409);

    const suspendSelfResponse = await adminAgent
      .patch(`/api/admin/users/${adminUser.id}/suspend`)
      .send({ reason: "An Admin must not be allowed to suspend themself" });
    expect(suspendSelfResponse.status).toBe(403);
  });

  it("shows recent Admin actions on the dashboard", async () => {
    const response = await adminAgent.get("/api/admin/dashboard");
    expect(response.status).toBe(200);

    const actions = response.body.data.dashboard.recentAdminActions;
    expect(
      actions.some(
        ({ action, targetId }) =>
          action === AdminActionType.REQUIREMENT_CLOSED &&
          targetId === requirement.id,
      ),
    ).toBe(true);
  });
});
