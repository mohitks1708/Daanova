import {
  DonationOfferStatus,
  NgoVerificationStatus,
  NotificationType,
  RequirementStatus,
} from "../generated/prisma/enums.ts";
import prisma from "../lib/prisma.js";
import AppError from "../utils/app-error.js";

const ngoOfferSelect = {
  id: true,
  requirementId: true,
  donorId: true,
  quantityOffered: true,
  itemCondition: true,
  itemDescription: true,
  donorMessage: true,
  deliveryMethod: true,
  pickupAddress: true,
  status: true,
  ngoResponseRemarks: true,
  acceptedAt: true,
  inProgressAt: true,
  receivedAt: true,
  completedAt: true,
  rejectedAt: true,
  cancelledAt: true,
  createdAt: true,
  updatedAt: true,
  donor: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      donorProfile: {
        select: {
          city: true,
          state: true,
        },
      },
    },
  },
  requirement: {
    select: {
      id: true,
      title: true,
      category: true,
      quantityNeeded: true,
      quantityFulfilled: true,
      unit: true,
      deliveryAddress: true,
      city: true,
      state: true,
      status: true,
    },
  },
};

async function findApprovedNgoProfile(database, userId) {
  const ngoProfile = await database.ngoProfile.findUnique({
    where: {
      userId,
    },
    select: {
      id: true,
      organizationName: true,
      verificationStatus: true,
    },
  });

  if (!ngoProfile) {
    throw new AppError("NGO profile not found", 404);
  }

  if (ngoProfile.verificationStatus !== NgoVerificationStatus.APPROVED) {
    throw new AppError(
      "Only an approved NGO can manage donation offers",
      403,
    );
  }

  return ngoProfile;
}

async function findOwnedOffer(database, ngoId, offerId) {
  const offer = await database.donationOffer.findFirst({
    where: {
      id: offerId,
      requirement: {
        ngoId,
      },
    },
    select: {
      id: true,
      donorId: true,
      quantityOffered: true,
      status: true,
      requirement: {
        select: {
          id: true,
          title: true,
          quantityNeeded: true,
          quantityFulfilled: true,
          status: true,
        },
      },
    },
  });

  if (!offer) {
    throw new AppError("Donation offer not found", 404);
  }

  return offer;
}

function createStatusNotification(
  transaction,
  { donorId, ngoId, typeTitle, message },
) {
  return transaction.notification.create({
    data: {
      userId: donorId,
      type: NotificationType.DONATION_STATUS_UPDATED,
      title: typeTitle,
      message,
      relatedNgoId: ngoId,
    },
  });
}

async function listNgoOffers(
  userId,
  { requirementId, status, page, limit },
) {
  const ngoProfile = await findApprovedNgoProfile(prisma, userId);
  const where = {
    requirement: {
      ngoId: ngoProfile.id,
    },
    ...(requirementId ? { requirementId } : {}),
    ...(status ? { status } : {}),
  };
  const [totalItems, offers] = await prisma.$transaction([
    prisma.donationOffer.count({ where }),
    prisma.donationOffer.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
      select: ngoOfferSelect,
    }),
  ]);

  return {
    offers,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

async function getNgoOffer(userId, offerId) {
  const ngoProfile = await findApprovedNgoProfile(prisma, userId);
  const offer = await prisma.donationOffer.findFirst({
    where: {
      id: offerId,
      requirement: {
        ngoId: ngoProfile.id,
      },
    },
    select: ngoOfferSelect,
  });

  if (!offer) {
    throw new AppError("Donation offer not found", 404);
  }

  return offer;
}

async function acceptNgoOffer(userId, offerId, remarks) {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const ngoProfile = await findApprovedNgoProfile(transaction, userId);
        const offer = await findOwnedOffer(transaction, ngoProfile.id, offerId);

        if (offer.status !== DonationOfferStatus.REQUESTED) {
          throw new AppError("Only a requested offer can be accepted", 409);
        }

        if (
          ![
            RequirementStatus.OPEN,
            RequirementStatus.IN_PROGRESS,
          ].includes(offer.requirement.status)
        ) {
          throw new AppError("This requirement is no longer active", 409);
        }

        const reservedOffers = await transaction.donationOffer.aggregate({
          where: {
            requirementId: offer.requirement.id,
            status: {
              in: [
                DonationOfferStatus.ACCEPTED,
                DonationOfferStatus.IN_PROGRESS,
              ],
            },
          },
          _sum: {
            quantityOffered: true,
          },
        });
        const reservedQuantity = reservedOffers._sum.quantityOffered || 0;
        const availableQuantity = Math.max(
          0,
          offer.requirement.quantityNeeded -
            offer.requirement.quantityFulfilled -
            reservedQuantity,
        );

        if (offer.quantityOffered > availableQuantity) {
          throw new AppError(
            `Only ${availableQuantity} item(s) remain available for acceptance`,
            409,
          );
        }

        const acceptedOffer = await transaction.donationOffer.update({
          where: {
            id: offerId,
          },
          data: {
            status: DonationOfferStatus.ACCEPTED,
            ngoResponseRemarks: remarks || null,
            acceptedAt: new Date(),
          },
          select: ngoOfferSelect,
        });

        if (offer.requirement.status === RequirementStatus.OPEN) {
          await transaction.donationRequirement.update({
            where: {
              id: offer.requirement.id,
            },
            data: {
              status: RequirementStatus.IN_PROGRESS,
            },
          });
        }

        await createStatusNotification(transaction, {
          donorId: offer.donorId,
          ngoId: ngoProfile.id,
          typeTitle: "Donation offer accepted",
          message: `${ngoProfile.organizationName} accepted your offer for ${offer.requirement.title}.`,
        });

        return acceptedOffer;
      },
      {
        isolationLevel: "Serializable",
      },
    );
  } catch (error) {
    if (error.code === "P2034") {
      throw new AppError(
        "Another offer was processed at the same time. Please try again.",
        409,
      );
    }

    throw error;
  }
}

async function rejectNgoOffer(userId, offerId, remarks) {
  return prisma.$transaction(async (transaction) => {
    const ngoProfile = await findApprovedNgoProfile(transaction, userId);
    const offer = await findOwnedOffer(transaction, ngoProfile.id, offerId);

    if (offer.status !== DonationOfferStatus.REQUESTED) {
      throw new AppError("Only a requested offer can be rejected", 409);
    }

    const rejectedOffer = await transaction.donationOffer.update({
      where: {
        id: offerId,
      },
      data: {
        status: DonationOfferStatus.REJECTED,
        ngoResponseRemarks: remarks,
        rejectedAt: new Date(),
      },
      select: ngoOfferSelect,
    });

    await createStatusNotification(transaction, {
      donorId: offer.donorId,
      ngoId: ngoProfile.id,
      typeTitle: "Donation offer not accepted",
      message: `${ngoProfile.organizationName} could not accept your offer for ${offer.requirement.title}. Reason: ${remarks}`,
    });

    return rejectedOffer;
  });
}

async function markNgoOfferInProgress(userId, offerId) {
  return prisma.$transaction(async (transaction) => {
    const ngoProfile = await findApprovedNgoProfile(transaction, userId);
    const offer = await findOwnedOffer(transaction, ngoProfile.id, offerId);

    if (offer.status !== DonationOfferStatus.ACCEPTED) {
      throw new AppError("Only an accepted offer can begin delivery", 409);
    }

    const updatedOffer = await transaction.donationOffer.update({
      where: {
        id: offerId,
      },
      data: {
        status: DonationOfferStatus.IN_PROGRESS,
        inProgressAt: new Date(),
      },
      select: ngoOfferSelect,
    });

    await createStatusNotification(transaction, {
      donorId: offer.donorId,
      ngoId: ngoProfile.id,
      typeTitle: "Donation delivery in progress",
      message: `Delivery is now in progress for your offer to ${ngoProfile.organizationName}.`,
    });

    return updatedOffer;
  });
}

async function confirmNgoOfferReceived(userId, offerId) {
  try {
    return await prisma.$transaction(
      async (transaction) => {
        const ngoProfile = await findApprovedNgoProfile(transaction, userId);
        const offer = await findOwnedOffer(transaction, ngoProfile.id, offerId);

        if (offer.status !== DonationOfferStatus.IN_PROGRESS) {
          throw new AppError(
            "Only an in-progress offer can be confirmed as received",
            409,
          );
        }

        const nextFulfilledQuantity =
          offer.requirement.quantityFulfilled + offer.quantityOffered;

        if (nextFulfilledQuantity > offer.requirement.quantityNeeded) {
          throw new AppError(
            "Receiving this offer would exceed the required quantity",
            409,
          );
        }

        const receivedOffer = await transaction.donationOffer.update({
          where: {
            id: offerId,
          },
          data: {
            status: DonationOfferStatus.RECEIVED,
            receivedAt: new Date(),
          },
          select: ngoOfferSelect,
        });

        await transaction.donationRequirement.update({
          where: {
            id: offer.requirement.id,
          },
          data: {
            quantityFulfilled: nextFulfilledQuantity,
            status:
              nextFulfilledQuantity === offer.requirement.quantityNeeded
                ? RequirementStatus.FULFILLED
                : RequirementStatus.IN_PROGRESS,
          },
        });

        await createStatusNotification(transaction, {
          donorId: offer.donorId,
          ngoId: ngoProfile.id,
          typeTitle: "Donation received",
          message: `${ngoProfile.organizationName} confirmed receiving your donation for ${offer.requirement.title}. An impact update will follow after the items are used.`,
        });

        return receivedOffer;
      },
      {
        isolationLevel: "Serializable",
      },
    );
  } catch (error) {
    if (error.code === "P2034") {
      throw new AppError(
        "Another donation was processed at the same time. Please try again.",
        409,
      );
    }

    throw error;
  }
}

export {
  acceptNgoOffer,
  confirmNgoOfferReceived,
  getNgoOffer,
  listNgoOffers,
  markNgoOfferInProgress,
  rejectNgoOffer,
};
