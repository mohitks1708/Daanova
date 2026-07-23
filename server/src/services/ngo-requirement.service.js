import {
  DonationOfferStatus,
  NgoVerificationStatus,
  RequirementStatus,
} from "../generated/prisma/enums.ts";
import prisma from "../lib/prisma.js";
import AppError from "../utils/app-error.js";

const requirementSelect = {
  id: true,
  ngoId: true,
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
  _count: {
    select: {
      donationOffers: true,
    },
  },
};

async function findApprovedNgoProfile(userId) {
  const ngoProfile = await prisma.ngoProfile.findUnique({
    where: {
      userId,
    },
    select: {
      id: true,
      verificationStatus: true,
    },
  });

  if (!ngoProfile) {
    throw new AppError("Create your NGO profile first", 404);
  }

  if (ngoProfile.verificationStatus !== NgoVerificationStatus.APPROVED) {
    throw new AppError(
      "Only an approved NGO can manage donation requirements",
      403,
    );
  }

  return ngoProfile;
}

async function createNgoRequirement(userId, requirementData) {
  const ngoProfile = await findApprovedNgoProfile(userId);

  return prisma.donationRequirement.create({
    data: {
      ngoId: ngoProfile.id,
      ...requirementData,
    },
    select: requirementSelect,
  });
}

async function listNgoRequirements(
  userId,
  { status, search, sort, page, limit },
) {
  const ngoProfile = await findApprovedNgoProfile(userId);
  const where = {
    ngoId: ngoProfile.id,
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { city: { contains: search, mode: "insensitive" } },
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
      orderBy: { createdAt: sort === "OLDEST" ? "asc" : "desc" },
      select: requirementSelect,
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

async function getNgoRequirement(userId, requirementId) {
  const ngoProfile = await findApprovedNgoProfile(userId);
  const requirement = await prisma.donationRequirement.findFirst({
    where: {
      id: requirementId,
      ngoId: ngoProfile.id,
    },
    select: requirementSelect,
  });

  if (!requirement) {
    throw new AppError("Donation requirement not found", 404);
  }

  return requirement;
}

async function updateNgoRequirement(userId, requirementId, requirementData) {
  const ngoProfile = await findApprovedNgoProfile(userId);

  return prisma.$transaction(async (transaction) => {
    const existingRequirement = await transaction.donationRequirement.findFirst({
      where: {
        id: requirementId,
        ngoId: ngoProfile.id,
      },
      select: {
        id: true,
        status: true,
        quantityFulfilled: true,
        unit: true,
      },
    });

    if (!existingRequirement) {
      throw new AppError("Donation requirement not found", 404);
    }

    if (
      existingRequirement.status === RequirementStatus.FULFILLED ||
      existingRequirement.status === RequirementStatus.CLOSED
    ) {
      throw new AppError(
        "A fulfilled or closed requirement cannot be updated",
        409,
      );
    }

    const [reservedOffers, offerCount] = await Promise.all([
      transaction.donationOffer.aggregate({
        where: {
          requirementId,
          status: {
            in: [
              DonationOfferStatus.ACCEPTED,
              DonationOfferStatus.IN_PROGRESS,
            ],
          },
        },
        _sum: { quantityOffered: true },
      }),
      transaction.donationOffer.count({ where: { requirementId } }),
    ]);
    const committedQuantity =
      existingRequirement.quantityFulfilled +
      (reservedOffers._sum.quantityOffered || 0);

    if (
      requirementData.quantityNeeded !== undefined &&
      requirementData.quantityNeeded < committedQuantity
    ) {
      throw new AppError(
        "Required quantity cannot be lower than items received or already accepted",
        409,
      );
    }

    if (
      requirementData.unit !== undefined &&
      requirementData.unit !== existingRequirement.unit &&
      offerCount > 0
    ) {
      throw new AppError(
        "The unit cannot be changed after donors have submitted offers",
        409,
      );
    }

    return transaction.donationRequirement.update({
      where: {
        id: requirementId,
      },
      data: requirementData,
      select: requirementSelect,
    });
  });
}

async function closeNgoRequirement(userId, requirementId) {
  const ngoProfile = await findApprovedNgoProfile(userId);

  return prisma.$transaction(async (transaction) => {
    const existingRequirement = await transaction.donationRequirement.findFirst({
      where: {
        id: requirementId,
        ngoId: ngoProfile.id,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!existingRequirement) {
      throw new AppError("Donation requirement not found", 404);
    }

    if (existingRequirement.status === RequirementStatus.CLOSED) {
      throw new AppError("Donation requirement is already closed", 409);
    }

    if (existingRequirement.status === RequirementStatus.FULFILLED) {
      throw new AppError("A fulfilled requirement cannot be closed", 409);
    }

    return transaction.donationRequirement.update({
      where: {
        id: requirementId,
      },
      data: {
        status: RequirementStatus.CLOSED,
      },
      select: requirementSelect,
    });
  });
}

export {
  closeNgoRequirement,
  createNgoRequirement,
  getNgoRequirement,
  listNgoRequirements,
  updateNgoRequirement,
};
