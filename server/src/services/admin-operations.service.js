import {
  AccountStatus,
  AdminActionType,
  AdminTargetType,
  DonationOfferStatus,
  ImpactReportStatus,
  NgoVerificationStatus,
  NotificationType,
  RequirementStatus,
  UserRole,
} from "../generated/prisma/enums.ts";
import prisma from "../lib/prisma.js";
import AppError from "../utils/app-error.js";

async function getAdminDashboard() {
  const [
    donorCount,
    ngoUserCount,
    adminCount,
    activeUserCount,
    suspendedUserCount,
    pendingNgoCount,
    approvedNgoCount,
    rejectedNgoCount,
    suspendedNgoCount,
    openRequirementCount,
    inProgressRequirementCount,
    fulfilledRequirementCount,
    requestedOfferCount,
    acceptedOfferCount,
    inProgressOfferCount,
    receivedOfferCount,
    completedOfferCount,
    publishedImpactReportCount,
    draftImpactReportCount,
    recentAdminActions,
  ] = await prisma.$transaction([
    prisma.user.count({ where: { role: UserRole.DONOR } }),
    prisma.user.count({ where: { role: UserRole.NGO } }),
    prisma.user.count({ where: { role: UserRole.ADMIN } }),
    prisma.user.count({ where: { accountStatus: AccountStatus.ACTIVE } }),
    prisma.user.count({ where: { accountStatus: AccountStatus.SUSPENDED } }),
    prisma.ngoProfile.count({
      where: { verificationStatus: NgoVerificationStatus.PENDING },
    }),
    prisma.ngoProfile.count({
      where: { verificationStatus: NgoVerificationStatus.APPROVED },
    }),
    prisma.ngoProfile.count({
      where: { verificationStatus: NgoVerificationStatus.REJECTED },
    }),
    prisma.ngoProfile.count({
      where: { verificationStatus: NgoVerificationStatus.SUSPENDED },
    }),
    prisma.donationRequirement.count({
      where: { status: RequirementStatus.OPEN },
    }),
    prisma.donationRequirement.count({
      where: { status: RequirementStatus.IN_PROGRESS },
    }),
    prisma.donationRequirement.count({
      where: { status: RequirementStatus.FULFILLED },
    }),
    prisma.donationOffer.count({
      where: { status: DonationOfferStatus.REQUESTED },
    }),
    prisma.donationOffer.count({
      where: { status: DonationOfferStatus.ACCEPTED },
    }),
    prisma.donationOffer.count({
      where: { status: DonationOfferStatus.IN_PROGRESS },
    }),
    prisma.donationOffer.count({
      where: { status: DonationOfferStatus.RECEIVED },
    }),
    prisma.donationOffer.count({
      where: { status: DonationOfferStatus.COMPLETED },
    }),
    prisma.donationImpactReport.count({
      where: { status: ImpactReportStatus.PUBLISHED },
    }),
    prisma.donationImpactReport.count({
      where: { status: ImpactReportStatus.DRAFT },
    }),
    prisma.adminActionLog.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        reason: true,
        createdAt: true,
        admin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return {
    users: {
      donors: donorCount,
      ngos: ngoUserCount,
      admins: adminCount,
      active: activeUserCount,
      suspended: suspendedUserCount,
    },
    ngos: {
      pending: pendingNgoCount,
      approved: approvedNgoCount,
      rejected: rejectedNgoCount,
      suspended: suspendedNgoCount,
    },
    requirements: {
      open: openRequirementCount,
      inProgress: inProgressRequirementCount,
      active: openRequirementCount + inProgressRequirementCount,
      fulfilled: fulfilledRequirementCount,
    },
    donationOffers: {
      requested: requestedOfferCount,
      accepted: acceptedOfferCount,
      inProgress: inProgressOfferCount,
      received: receivedOfferCount,
      completed: completedOfferCount,
    },
    impactReports: {
      published: publishedImpactReportCount,
      draft: draftImpactReportCount,
      requiringAttention: receivedOfferCount,
    },
    recentAdminActions,
  };
}

async function listAdminUsers({ role, accountStatus, search, page, limit }) {
  const where = {
    ...(role ? { role } : {}),
    ...(accountStatus ? { accountStatus } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [totalItems, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        accountStatus: true,
        emailVerified: true,
        createdAt: true,
        donorProfile: {
          select: { city: true, state: true },
        },
        ngoProfile: {
          select: {
            id: true,
            organizationName: true,
            verificationStatus: true,
            city: true,
            state: true,
          },
        },
      },
    }),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

async function getAdminUser(userId) {
  const [user, accountHistory] = await prisma.$transaction([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      accountStatus: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
      donorProfile: true,
      ngoProfile: {
        select: {
          id: true,
          organizationName: true,
          registrationNumber: true,
          category: true,
          city: true,
          state: true,
          verificationStatus: true,
          createdAt: true,
        },
      },
      _count: {
        select: {
          donationOffers: true,
          notifications: true,
          sessions: true,
        },
      },
      },
    }),
    prisma.adminActionLog.findMany({
      where: {
        targetType: AdminTargetType.USER,
        targetId: userId,
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        reason: true,
        createdAt: true,
        admin: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return { ...user, accountHistory };
}

async function suspendAdminUser(adminId, userId, reason) {
  return prisma.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, accountStatus: true },
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (userId === adminId) {
      throw new AppError("You cannot suspend your own account", 403);
    }

    if (user.role === UserRole.ADMIN) {
      throw new AppError("Admin accounts cannot be suspended here", 403);
    }

    if (user.accountStatus === AccountStatus.SUSPENDED) {
      throw new AppError("This account is already suspended", 409);
    }

    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new AppError("Only an active account can be suspended", 409);
    }

    const updatedUser = await transaction.user.update({
      where: { id: userId },
      data: { accountStatus: AccountStatus.SUSPENDED },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        accountStatus: true,
      },
    });

    await transaction.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await transaction.adminActionLog.create({
      data: {
        adminId,
        action: AdminActionType.USER_SUSPENDED,
        targetType: AdminTargetType.USER,
        targetId: userId,
        reason,
      },
    });

    await transaction.notification.create({
      data: {
        userId,
        type: NotificationType.SYSTEM,
        title: "Daanova account suspended",
        message: `Your account was suspended. Reason: ${reason}`,
      },
    });

    return updatedUser;
  });
}

async function reactivateAdminUser(adminId, userId, reason) {
  return prisma.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, accountStatus: true },
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (user.role === UserRole.ADMIN) {
      throw new AppError("Admin accounts cannot be reactivated here", 403);
    }

    if (user.accountStatus !== AccountStatus.SUSPENDED) {
      throw new AppError("Only a suspended account can be reactivated", 409);
    }

    const updatedUser = await transaction.user.update({
      where: { id: userId },
      data: { accountStatus: AccountStatus.ACTIVE },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        accountStatus: true,
      },
    });

    await transaction.adminActionLog.create({
      data: {
        adminId,
        action: AdminActionType.USER_REACTIVATED,
        targetType: AdminTargetType.USER,
        targetId: userId,
        reason,
      },
    });

    await transaction.notification.create({
      data: {
        userId,
        type: NotificationType.SYSTEM,
        title: "Daanova account reactivated",
        message: `Your account was reactivated. Note: ${reason}`,
      },
    });

    return updatedUser;
  });
}

async function listAdminRequirements({
  status,
  category,
  ngoId,
  search,
  page,
  limit,
}) {
  const where = {
    ...(status ? { status } : {}),
    ...(category ? { category } : {}),
    ...(ngoId ? { ngoId } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            {
              ngo: {
                organizationName: { contains: search, mode: "insensitive" },
              },
            },
          ],
        }
      : {}),
  };
  const [totalItems, requirements] = await prisma.$transaction([
    prisma.donationRequirement.count({ where }),
    prisma.donationRequirement.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        category: true,
        quantityNeeded: true,
        quantityFulfilled: true,
        unit: true,
        urgency: true,
        status: true,
        city: true,
        state: true,
        deadline: true,
        createdAt: true,
        ngo: {
          select: {
            id: true,
            organizationName: true,
            verificationStatus: true,
          },
        },
        _count: { select: { donationOffers: true } },
      },
    }),
  ]);

  return {
    requirements,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

async function getAdminRequirement(requirementId) {
  const requirement = await prisma.donationRequirement.findUnique({
    where: { id: requirementId },
    select: {
      id: true,
      title: true,
      category: true,
      description: true,
      quantityNeeded: true,
      quantityFulfilled: true,
      unit: true,
      urgency: true,
      deadline: true,
      deliveryAddress: true,
      city: true,
      state: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      ngo: {
        select: {
          id: true,
          organizationName: true,
          registrationNumber: true,
          verificationStatus: true,
          user: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      },
      donationOffers: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          quantityOffered: true,
          status: true,
          createdAt: true,
          donor: { select: { id: true, name: true, email: true } },
        },
      },
      _count: { select: { donationOffers: true } },
    },
  });

  if (!requirement) {
    throw new AppError("Donation requirement not found", 404);
  }

  return requirement;
}

async function closeAdminRequirement(adminId, requirementId, reason) {
  return prisma.$transaction(async (transaction) => {
    const requirement = await transaction.donationRequirement.findUnique({
      where: { id: requirementId },
      select: {
        id: true,
        title: true,
        status: true,
        ngo: { select: { id: true, userId: true, organizationName: true } },
      },
    });

    if (!requirement) {
      throw new AppError("Donation requirement not found", 404);
    }

    if (
      ![
        RequirementStatus.OPEN,
        RequirementStatus.IN_PROGRESS,
      ].includes(requirement.status)
    ) {
      throw new AppError("Only an active requirement can be closed", 409);
    }

    const affectedOffers = await transaction.donationOffer.findMany({
      where: {
        requirementId,
        status: {
          in: [
            DonationOfferStatus.REQUESTED,
            DonationOfferStatus.ACCEPTED,
            DonationOfferStatus.IN_PROGRESS,
          ],
        },
      },
      select: { id: true, donorId: true, status: true },
    });
    const pendingOffers = affectedOffers.filter(
      (offer) => offer.status === DonationOfferStatus.REQUESTED,
    );
    const ongoingOffers = affectedOffers.filter((offer) =>
      [DonationOfferStatus.ACCEPTED, DonationOfferStatus.IN_PROGRESS].includes(
        offer.status,
      ),
    );

    const updatedRequirement = await transaction.donationRequirement.update({
      where: { id: requirementId },
      data: { status: RequirementStatus.CLOSED },
      select: {
        id: true,
        title: true,
        status: true,
        updatedAt: true,
      },
    });

    if (pendingOffers.length > 0) {
      await transaction.donationOffer.updateMany({
        where: { id: { in: pendingOffers.map((offer) => offer.id) } },
        data: {
          status: DonationOfferStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });
      await transaction.notification.createMany({
        data: pendingOffers.map((offer) => ({
          userId: offer.donorId,
          type: NotificationType.DONATION_STATUS_UPDATED,
          title: "Donation requirement closed",
          message: `Your pending offer for ${requirement.title} was cancelled because Daanova closed the requirement.`,
          relatedNgoId: requirement.ngo.id,
        })),
      });
    }

    await transaction.adminActionLog.create({
      data: {
        adminId,
        action: AdminActionType.REQUIREMENT_CLOSED,
        targetType: AdminTargetType.REQUIREMENT,
        targetId: requirementId,
        reason,
      },
    });

    await transaction.notification.create({
      data: {
        userId: requirement.ngo.userId,
        type: NotificationType.SYSTEM,
        title: "Donation requirement closed by Admin",
        message: `${requirement.title} was closed by Daanova. ${pendingOffers.length} pending offer(s) were cancelled and ${ongoingOffers.length} accepted or in-progress offer(s) remain active. Reason: ${reason}`,
        relatedNgoId: requirement.ngo.id,
      },
    });

    return {
      ...updatedRequirement,
      pendingOffersCancelled: pendingOffers.length,
      ongoingOffersPreserved: ongoingOffers.length,
    };
  });
}

export {
  closeAdminRequirement,
  getAdminDashboard,
  getAdminRequirement,
  getAdminUser,
  listAdminRequirements,
  listAdminUsers,
  reactivateAdminUser,
  suspendAdminUser,
};
