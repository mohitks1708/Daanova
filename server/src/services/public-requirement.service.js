import {
  NgoVerificationStatus,
  RequirementStatus,
} from "../generated/prisma/enums.ts";
import prisma from "../lib/prisma.js";
import AppError from "../utils/app-error.js";

const publicRequirementSelect = {
  id: true,
  title: true,
  category: true,
  description: true,
  quantityNeeded: true,
  quantityFulfilled: true,
  unit: true,
  urgency: true,
  deadline: true,
  city: true,
  state: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  ngo: {
    select: {
      id: true,
      organizationName: true,
      category: true,
      description: true,
      city: true,
      state: true,
      websiteUrl: true,
      logoUrl: true,
      verificationStatus: true,
      verifiedAt: true,
    },
  },
};

function addProgress(requirement) {
  return {
    ...requirement,
    progressPercentage: Math.min(
      100,
      Math.round(
        (requirement.quantityFulfilled / requirement.quantityNeeded) * 100,
      ),
    ),
  };
}

function buildPublicRequirementWhere({
  category,
  urgency,
  city,
  state,
  search,
}) {
  return {
    status: {
      in: [RequirementStatus.OPEN, RequirementStatus.IN_PROGRESS],
    },
    ngo: {
      verificationStatus: NgoVerificationStatus.APPROVED,
    },
    ...(category ? { category } : {}),
    ...(urgency ? { urgency } : {}),
    ...(city
      ? {
          city: {
            contains: city,
            mode: "insensitive",
          },
        }
      : {}),
    ...(state
      ? {
          state: {
            contains: state,
            mode: "insensitive",
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            {
              title: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              description: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              ngo: {
                organizationName: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            },
          ],
        }
      : {}),
  };
}

async function listPublicRequirements(filters) {
  const { page, limit } = filters;
  const where = buildPublicRequirementWhere(filters);
  const [totalItems, requirements] = await prisma.$transaction([
    prisma.donationRequirement.count({ where }),
    prisma.donationRequirement.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
      select: publicRequirementSelect,
    }),
  ]);

  return {
    requirements: requirements.map(addProgress),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

async function getPublicRequirement(requirementId) {
  const requirement = await prisma.donationRequirement.findFirst({
    where: {
      id: requirementId,
      status: {
        in: [RequirementStatus.OPEN, RequirementStatus.IN_PROGRESS],
      },
      ngo: {
        verificationStatus: NgoVerificationStatus.APPROVED,
      },
    },
    select: publicRequirementSelect,
  });

  if (!requirement) {
    throw new AppError("Donation requirement not found", 404);
  }

  return addProgress(requirement);
}

export { getPublicRequirement, listPublicRequirements };
