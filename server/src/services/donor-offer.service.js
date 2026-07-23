import {
  DonationDeliveryMethod,
  DonationOfferStatus,
  NgoVerificationStatus,
  NotificationType,
  RequirementStatus,
} from "../generated/prisma/enums.ts";
import prisma from "../lib/prisma.js";
import AppError from "../utils/app-error.js";

const activeOfferStatuses = [
  DonationOfferStatus.REQUESTED,
  DonationOfferStatus.ACCEPTED,
  DonationOfferStatus.IN_PROGRESS,
  DonationOfferStatus.RECEIVED,
];

const reservedOfferStatuses = [
  DonationOfferStatus.ACCEPTED,
  DonationOfferStatus.IN_PROGRESS,
];

const donorOfferSelect = {
  id: true,
  requirementId: true,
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
  requirement: {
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
      ngo: {
        select: {
          id: true,
          organizationName: true,
          category: true,
          logoUrl: true,
          verificationStatus: true,
        },
      },
    },
  },
};

function hidePrivateDeliveryAddress(offer) {
  const maySeeDeliveryAddress = [
    DonationOfferStatus.ACCEPTED,
    DonationOfferStatus.IN_PROGRESS,
    DonationOfferStatus.RECEIVED,
    DonationOfferStatus.COMPLETED,
  ].includes(offer.status);

  if (maySeeDeliveryAddress) {
    return offer;
  }

  const safeRequirement = { ...offer.requirement };
  delete safeRequirement.deliveryAddress;

  return {
    ...offer,
    requirement: safeRequirement,
  };
}

async function createDonorOffer(donorId, offerData) {
  return prisma.$transaction(async (transaction) => {
    const requirement = await transaction.donationRequirement.findFirst({
      where: {
        id: offerData.requirementId,
        status: {
          in: [RequirementStatus.OPEN, RequirementStatus.IN_PROGRESS],
        },
        ngo: {
          verificationStatus: NgoVerificationStatus.APPROVED,
        },
      },
      select: {
        id: true,
        title: true,
        quantityNeeded: true,
        quantityFulfilled: true,
        deadline: true,
        ngo: {
          select: {
            id: true,
            userId: true,
            organizationName: true,
          },
        },
      },
    });

    if (!requirement) {
      throw new AppError("Active donation requirement not found", 404);
    }

    if (requirement.deadline && requirement.deadline <= new Date()) {
      throw new AppError("This donation requirement has passed its deadline", 409);
    }

    const existingActiveOffer = await transaction.donationOffer.findFirst({
      where: {
        donorId,
        requirementId: requirement.id,
        status: {
          in: activeOfferStatuses,
        },
      },
      select: {
        id: true,
      },
    });

    if (existingActiveOffer) {
      throw new AppError(
        "You already have an active offer for this requirement",
        409,
      );
    }

    const reservedOffers = await transaction.donationOffer.aggregate({
      where: {
        requirementId: requirement.id,
        status: {
          in: reservedOfferStatuses,
        },
      },
      _sum: {
        quantityOffered: true,
      },
    });

    const reservedQuantity = reservedOffers._sum.quantityOffered || 0;
    const availableQuantity = Math.max(
      0,
      requirement.quantityNeeded -
        requirement.quantityFulfilled -
        reservedQuantity,
    );

    if (availableQuantity === 0) {
      throw new AppError(
        "This requirement currently has no available quantity",
        409,
      );
    }

    if (offerData.quantityOffered > availableQuantity) {
      throw new AppError(
        `You can currently offer at most ${availableQuantity} item(s)`,
        409,
      );
    }

    const offer = await transaction.donationOffer.create({
      data: {
        ...offerData,
        donorId,
        donorMessage: offerData.donorMessage || null,
        pickupAddress:
          offerData.deliveryMethod === DonationDeliveryMethod.NGO_PICKUP
            ? offerData.pickupAddress
            : null,
      },
      select: donorOfferSelect,
    });

    await transaction.notification.create({
      data: {
        userId: requirement.ngo.userId,
        type: NotificationType.SYSTEM,
        title: "New donation offer received",
        message: `A donor offered ${offer.quantityOffered} ${offer.requirement.unit} for ${requirement.title}. Review it in Incoming Offers.`,
        relatedNgoId: requirement.ngo.id,
      },
    });

    return hidePrivateDeliveryAddress(offer);
  });
}

async function listDonorOffers(donorId, { status, search, sort, page, limit }) {
  const where = {
    donorId,
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { itemDescription: { contains: search, mode: "insensitive" } },
            {
              requirement: {
                title: { contains: search, mode: "insensitive" },
              },
            },
            {
              requirement: {
                ngo: {
                  organizationName: { contains: search, mode: "insensitive" },
                },
              },
            },
          ],
        }
      : {}),
  };
  const [totalItems, offers] = await prisma.$transaction([
    prisma.donationOffer.count({ where }),
    prisma.donationOffer.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: sort === "OLDEST" ? "asc" : "desc" },
      select: donorOfferSelect,
    }),
  ]);

  return {
    offers: offers.map(hidePrivateDeliveryAddress),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

async function getDonorOffer(donorId, offerId) {
  const offer = await prisma.donationOffer.findFirst({
    where: {
      id: offerId,
      donorId,
    },
    select: donorOfferSelect,
  });

  if (!offer) {
    throw new AppError("Donation offer not found", 404);
  }

  return hidePrivateDeliveryAddress(offer);
}

async function cancelDonorOffer(donorId, offerId) {
  return prisma.$transaction(async (transaction) => {
    const existingOffer = await transaction.donationOffer.findFirst({
      where: {
        id: offerId,
        donorId,
      },
      select: {
        id: true,
        status: true,
        requirement: {
          select: {
            title: true,
            ngo: {
              select: {
                id: true,
                userId: true,
              },
            },
          },
        },
      },
    });

    if (!existingOffer) {
      throw new AppError("Donation offer not found", 404);
    }

    if (
      ![
        DonationOfferStatus.REQUESTED,
        DonationOfferStatus.ACCEPTED,
      ].includes(existingOffer.status)
    ) {
      throw new AppError(
        "This donation offer can no longer be cancelled",
        409,
      );
    }

    const offer = await transaction.donationOffer.update({
      where: {
        id: offerId,
      },
      data: {
        status: DonationOfferStatus.CANCELLED,
        cancelledAt: new Date(),
      },
      select: donorOfferSelect,
    });

    await transaction.notification.create({
      data: {
        userId: existingOffer.requirement.ngo.userId,
        type: NotificationType.SYSTEM,
        title: "Donation offer cancelled",
        message: `A donor cancelled their offer for ${existingOffer.requirement.title}.`,
        relatedNgoId: existingOffer.requirement.ngo.id,
      },
    });

    return hidePrivateDeliveryAddress(offer);
  });
}

export {
  cancelDonorOffer,
  createDonorOffer,
  getDonorOffer,
  listDonorOffers,
};
