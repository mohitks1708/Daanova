import prisma from "../lib/prisma.js";
import AppError from "../utils/app-error.js";

const ngoProfileSelect = {
  id: true,
  organizationName: true,
  registrationNumber: true,
  yearEstablished: true,
  category: true,
  description: true,
  address: true,
  city: true,
  state: true,
  websiteUrl: true,
  logoUrl: true,
  verificationStatus: true,
  verificationRemarks: true,
  verifiedAt: true,
  createdAt: true,
  updatedAt: true,
};

async function createNgoProfile(userId, profileData) {
  const existingProfile = await prisma.ngoProfile.findUnique({
    where: {
      userId,
    },
    select: {
      id: true,
    },
  });

  if (existingProfile) {
    throw new AppError("This NGO account already has a profile", 409);
  }

  try {
    return await prisma.ngoProfile.create({
      data: {
        userId,
        ...profileData,
      },
      select: ngoProfileSelect,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError(
        "An NGO profile with this registration number already exists",
        409,
      );
    }

    throw error;
  }
}

async function getNgoProfile(userId) {
  const ngoProfile = await prisma.ngoProfile.findUnique({
    where: {
      userId,
    },
    select: ngoProfileSelect,
  });

  if (!ngoProfile) {
    throw new AppError("NGO profile not found", 404);
  }

  return ngoProfile;
}

export { createNgoProfile, getNgoProfile };
