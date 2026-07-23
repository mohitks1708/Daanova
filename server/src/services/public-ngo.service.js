import {
  DonationOfferStatus,
  ImpactReportStatus,
  NgoVerificationStatus,
  RequirementStatus,
} from "../generated/prisma/enums.ts";
import prisma from "../lib/prisma.js";
import AppError from "../utils/app-error.js";

const publicNgoSelect = {
  id: true,
  organizationName: true,
  yearEstablished: true,
  category: true,
  description: true,
  city: true,
  state: true,
  websiteUrl: true,
  logoUrl: true,
  verificationStatus: true,
  verifiedAt: true,
  createdAt: true,
};

function buildNgoWhere({ category, city, state, search }) {
  return {
    verificationStatus: NgoVerificationStatus.APPROVED,
    ...(category ? { category } : {}),
    ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
    ...(state ? { state: { contains: state, mode: "insensitive" } } : {}),
    ...(search
      ? {
          OR: [
            { organizationName: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { city: { contains: search, mode: "insensitive" } },
            { state: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}

async function listPublicNgos(filters) {
  const { page, limit } = filters;
  const where = buildNgoWhere(filters);
  const [totalItems, ngos] = await prisma.$transaction([
    prisma.ngoProfile.count({ where }),
    prisma.ngoProfile.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ verifiedAt: "desc" }, { organizationName: "asc" }],
      select: {
        ...publicNgoSelect,
        _count: {
          select: {
            donationRequirements: {
              where: {
                status: { in: [RequirementStatus.OPEN, RequirementStatus.IN_PROGRESS] },
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    ngos: ngos.map(({ _count, ...ngo }) => ({
      ...ngo,
      activeRequirementsCount: _count.donationRequirements,
    })),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

async function getPublicNgo(ngoId) {
  const ngo = await prisma.ngoProfile.findFirst({
    where: {
      id: ngoId,
      verificationStatus: NgoVerificationStatus.APPROVED,
    },
    select: {
      ...publicNgoSelect,
      donationRequirements: {
        where: {
          status: { in: [RequirementStatus.OPEN, RequirementStatus.IN_PROGRESS] },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          category: true,
          quantityNeeded: true,
          quantityFulfilled: true,
          unit: true,
          urgency: true,
          deadline: true,
          city: true,
          state: true,
          status: true,
        },
      },
    },
  });

  if (!ngo) {
    throw new AppError("Verified NGO not found", 404);
  }

  const [totalRequirements, completedRequirements, publishedImpactReports, completedDonations] =
    await prisma.$transaction([
      prisma.donationRequirement.count({ where: { ngoId } }),
      prisma.donationRequirement.count({
        where: { ngoId, status: RequirementStatus.FULFILLED },
      }),
      prisma.donationImpactReport.count({
        where: { ngoId, status: ImpactReportStatus.PUBLISHED },
      }),
      prisma.donationOffer.count({
        where: {
          requirement: { ngoId },
          status: DonationOfferStatus.COMPLETED,
        },
      }),
    ]);

  return {
    ...ngo,
    donationRequirements: ngo.donationRequirements.map((requirement) => ({
      ...requirement,
      progressPercentage: Math.min(
        100,
        Math.round(
          (requirement.quantityFulfilled / requirement.quantityNeeded) * 100,
        ),
      ),
    })),
    trustMetrics: {
      totalRequirements,
      completedRequirements,
      publishedImpactReports,
      completedDonations,
      requirementCompletionRate:
        totalRequirements === 0
          ? null
          : Math.round((completedRequirements / totalRequirements) * 100),
    },
  };
}

async function getPublicPlatformStats() {
  const [verifiedNgos, activeRequirements, completedDonations, publishedImpactReports] =
    await prisma.$transaction([
      prisma.ngoProfile.count({
        where: { verificationStatus: NgoVerificationStatus.APPROVED },
      }),
      prisma.donationRequirement.count({
        where: {
          status: { in: [RequirementStatus.OPEN, RequirementStatus.IN_PROGRESS] },
          ngo: { verificationStatus: NgoVerificationStatus.APPROVED },
        },
      }),
      prisma.donationOffer.count({
        where: { status: DonationOfferStatus.COMPLETED },
      }),
      prisma.donationImpactReport.count({
        where: { status: ImpactReportStatus.PUBLISHED },
      }),
    ]);

  return { verifiedNgos, activeRequirements, completedDonations, publishedImpactReports };
}

export { getPublicNgo, getPublicPlatformStats, listPublicNgos };
