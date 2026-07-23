import { randomUUID } from "node:crypto";
import path from "node:path";
import {
  DonationOfferStatus,
  ImpactReportStatus,
  NgoVerificationStatus,
  NotificationType,
  UserRole,
} from "../generated/prisma/enums.ts";
import prisma from "../lib/prisma.js";
import {
  deletePrivateObject,
  getPrivateObject,
  putPrivateObject,
} from "../lib/private-storage.js";
import AppError from "../utils/app-error.js";

const fileExtensions = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

const impactReportSelect = {
  id: true,
  offerId: true,
  ngoId: true,
  usageTitle: true,
  usageSummary: true,
  usageLocation: true,
  beneficiaryDetails: true,
  beneficiariesCount: true,
  usedAt: true,
  status: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  evidence: {
    orderBy: {
      uploadedAt: "asc",
    },
    select: {
      id: true,
      evidenceType: true,
      originalFileName: true,
      mimeType: true,
      fileSize: true,
      uploadedAt: true,
    },
  },
  offer: {
    select: {
      id: true,
      donorId: true,
      quantityOffered: true,
      itemCondition: true,
      status: true,
      requirement: {
        select: {
          id: true,
          title: true,
          category: true,
          unit: true,
        },
      },
    },
  },
  ngo: {
    select: {
      id: true,
      organizationName: true,
      logoUrl: true,
      verificationStatus: true,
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
      "Only an approved NGO can manage impact reports",
      403,
    );
  }

  return ngoProfile;
}

async function createImpactReport(userId, offerId, reportData) {
  return prisma.$transaction(async (transaction) => {
    const ngoProfile = await findApprovedNgoProfile(transaction, userId);
    const offer = await transaction.donationOffer.findFirst({
      where: {
        id: offerId,
        status: DonationOfferStatus.RECEIVED,
        requirement: {
          ngoId: ngoProfile.id,
        },
      },
      select: {
        id: true,
        impactReport: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!offer) {
      throw new AppError(
        "A report can only be created for a received donation",
        409,
      );
    }

    if (offer.impactReport) {
      throw new AppError("This donation already has an impact report", 409);
    }

    return transaction.donationImpactReport.create({
      data: {
        offerId,
        ngoId: ngoProfile.id,
        ...reportData,
        beneficiaryDetails: reportData.beneficiaryDetails || null,
        beneficiariesCount: reportData.beneficiariesCount || null,
      },
      select: impactReportSelect,
    });
  });
}

async function getNgoImpactReport(userId, offerId) {
  const ngoProfile = await findApprovedNgoProfile(prisma, userId);
  const report = await prisma.donationImpactReport.findFirst({
    where: {
      offerId,
      ngoId: ngoProfile.id,
    },
    select: impactReportSelect,
  });

  if (!report) {
    throw new AppError("Impact report not found", 404);
  }

  return report;
}

async function updateImpactReport(userId, reportId, reportData) {
  const ngoProfile = await findApprovedNgoProfile(prisma, userId);
  const report = await prisma.donationImpactReport.findFirst({
    where: {
      id: reportId,
      ngoId: ngoProfile.id,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!report) {
    throw new AppError("Impact report not found", 404);
  }

  if (report.status !== ImpactReportStatus.DRAFT) {
    throw new AppError("A published impact report cannot be edited", 409);
  }

  return prisma.donationImpactReport.update({
    where: {
      id: reportId,
    },
    data: reportData,
    select: impactReportSelect,
  });
}

async function uploadImpactEvidence(
  userId,
  reportId,
  evidenceType,
  file,
) {
  const ngoProfile = await findApprovedNgoProfile(prisma, userId);
  const report = await prisma.donationImpactReport.findFirst({
    where: {
      id: reportId,
      ngoId: ngoProfile.id,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!report) {
    throw new AppError("Impact report not found", 404);
  }

  if (report.status !== ImpactReportStatus.DRAFT) {
    throw new AppError("Evidence cannot be added after publication", 409);
  }

  const storageKey = path.posix.join(
    "impact-evidence",
    `${randomUUID()}.${fileExtensions[file.mimetype]}`,
  );
  await putPrivateObject({
    storageKey,
    body: file.buffer,
    contentType: file.mimetype,
  });

  try {
    return await prisma.impactEvidence.create({
      data: {
        impactReportId: reportId,
        evidenceType,
        storageKey,
        originalFileName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
      },
      select: {
        id: true,
        evidenceType: true,
        originalFileName: true,
        mimeType: true,
        fileSize: true,
        uploadedAt: true,
      },
    });
  } catch (error) {
    await deletePrivateObject(storageKey).catch(() => {});
    throw error;
  }
}

async function deleteImpactEvidence(userId, reportId, evidenceId) {
  const ngoProfile = await findApprovedNgoProfile(prisma, userId);
  const evidence = await prisma.impactEvidence.findFirst({
    where: {
      id: evidenceId,
      impactReportId: reportId,
      impactReport: {
        ngoId: ngoProfile.id,
      },
    },
    select: {
      id: true,
      storageKey: true,
      impactReport: {
        select: {
          status: true,
        },
      },
    },
  });

  if (!evidence) {
    throw new AppError("Impact evidence not found", 404);
  }

  if (evidence.impactReport.status !== ImpactReportStatus.DRAFT) {
    throw new AppError("Published evidence cannot be deleted", 409);
  }

  await prisma.impactEvidence.delete({
    where: {
      id: evidenceId,
    },
  });

  await deletePrivateObject(evidence.storageKey);
}

async function publishImpactReport(userId, reportId) {
  return prisma.$transaction(async (transaction) => {
    const ngoProfile = await findApprovedNgoProfile(transaction, userId);
    const report = await transaction.donationImpactReport.findFirst({
      where: {
        id: reportId,
        ngoId: ngoProfile.id,
      },
      select: {
        id: true,
        status: true,
        usageTitle: true,
        usageSummary: true,
        usageLocation: true,
        offer: {
          select: {
            id: true,
            donorId: true,
            status: true,
            requirement: {
              select: {
                title: true,
              },
            },
          },
        },
        _count: {
          select: {
            evidence: true,
          },
        },
      },
    });

    if (!report) {
      throw new AppError("Impact report not found", 404);
    }

    if (report.status !== ImpactReportStatus.DRAFT) {
      throw new AppError("Impact report is already published", 409);
    }

    if (report.offer.status !== DonationOfferStatus.RECEIVED) {
      throw new AppError("Only a received donation can be completed", 409);
    }

    if (report._count.evidence === 0) {
      throw new AppError(
        "Upload at least one evidence file before publication",
        409,
      );
    }

    const publishedAt = new Date();
    const publishedReport = await transaction.donationImpactReport.update({
      where: {
        id: reportId,
      },
      data: {
        status: ImpactReportStatus.PUBLISHED,
        publishedAt,
      },
      select: impactReportSelect,
    });

    await transaction.donationOffer.update({
      where: {
        id: report.offer.id,
      },
      data: {
        status: DonationOfferStatus.COMPLETED,
        completedAt: publishedAt,
      },
    });

    await transaction.notification.create({
      data: {
        userId: report.offer.donorId,
        type: NotificationType.IMPACT_REPORT_PUBLISHED,
        title: "See how your donation was used",
        message: `${ngoProfile.organizationName} used your donation for ${report.offer.requirement.title} at ${report.usageLocation}. ${report.usageSummary}`,
        relatedNgoId: ngoProfile.id,
      },
    });

    return publishedReport;
  });
}

async function getDonorImpactReport(userId, offerId) {
  const report = await prisma.donationImpactReport.findFirst({
    where: {
      offerId,
      status: ImpactReportStatus.PUBLISHED,
      offer: {
        donorId: userId,
      },
    },
    select: impactReportSelect,
  });

  if (!report) {
    throw new AppError("Published impact report not found", 404);
  }

  return report;
}

async function getImpactEvidenceFile(user, evidenceId) {
  const evidence = await prisma.impactEvidence.findUnique({
    where: {
      id: evidenceId,
    },
    select: {
      storageKey: true,
      originalFileName: true,
      mimeType: true,
      impactReport: {
        select: {
          status: true,
          ngo: {
            select: {
              userId: true,
            },
          },
          offer: {
            select: {
              donorId: true,
            },
          },
        },
      },
    },
  });

  if (!evidence) {
    throw new AppError("Impact evidence not found", 404);
  }

  const isAdmin = user.role === UserRole.ADMIN;
  const isOwningNgo =
    user.role === UserRole.NGO &&
    evidence.impactReport.ngo.userId === user.id;
  const isAssociatedDonor =
    user.role === UserRole.DONOR &&
    evidence.impactReport.offer.donorId === user.id &&
    evidence.impactReport.status === ImpactReportStatus.PUBLISHED;

  if (!isAdmin && !isOwningNgo && !isAssociatedDonor) {
    throw new AppError("You cannot access this impact evidence", 403);
  }

  const fileBuffer = await getPrivateObject(evidence.storageKey);

  if (!fileBuffer) {
    throw new AppError("Stored impact evidence file not found", 404);
  }

  return {
    fileBuffer,
    originalFileName: evidence.originalFileName,
    mimeType: evidence.mimeType,
  };
}

export {
  createImpactReport,
  deleteImpactEvidence,
  getDonorImpactReport,
  getImpactEvidenceFile,
  getNgoImpactReport,
  publishImpactReport,
  updateImpactReport,
  uploadImpactEvidence,
};
