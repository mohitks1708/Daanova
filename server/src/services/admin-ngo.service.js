import prisma from "../lib/prisma.js";
import { getPrivateObject } from "../lib/private-storage.js";
import {
  AdminActionType,
  AdminTargetType,
  NgoDocumentType,
  NgoDocumentReviewStatus,
  NgoVerificationStatus,
  NotificationType,
} from "../generated/prisma/enums.ts";
import AppError from "../utils/app-error.js";

async function listAdminNgos({
  status,
  category,
  state,
  dateFrom,
  dateTo,
  page,
  limit,
  search,
}) {
  const dateToInclusive = dateTo ? new Date(dateTo) : null;
  dateToInclusive?.setHours(23, 59, 59, 999);
  const where = {
    ...(status !== "ALL" ? { verificationStatus: status } : {}),
    ...(category ? { category } : {}),
    ...(state
      ? { state: { contains: state, mode: "insensitive" } }
      : {}),
    ...(dateFrom || dateToInclusive
      ? {
          createdAt: {
            ...(dateFrom ? { gte: dateFrom } : {}),
            ...(dateToInclusive ? { lte: dateToInclusive } : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            {
              organizationName: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              registrationNumber: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              city: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              state: {
                contains: search,
                mode: "insensitive",
              },
            },
          ],
        }
      : {}),
  };

  const [totalItems, ngos] = await prisma.$transaction([
    prisma.ngoProfile.count({ where }),
    prisma.ngoProfile.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: "asc",
      },
      select: {
        id: true,
        organizationName: true,
        registrationNumber: true,
        category: true,
        city: true,
        state: true,
        verificationStatus: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            accountStatus: true,
          },
        },
        _count: {
          select: {
            documents: true,
          },
        },
        documents: {
          select: {
            documentType: true,
            reviewStatus: true,
          },
        },
      },
    }),
  ]);

  return {
    ngos,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  };
}

async function getAdminNgoDetails(ngoId) {
  const [ngo, verificationHistory] = await prisma.$transaction([
    prisma.ngoProfile.findUnique({
      where: {
        id: ngoId,
      },
      select: {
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
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          accountStatus: true,
          emailVerified: true,
          createdAt: true,
        },
      },
      verifiedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      documents: {
        orderBy: {
          uploadedAt: "desc",
        },
        select: {
          id: true,
          documentType: true,
          originalFileName: true,
          mimeType: true,
          fileSize: true,
          reviewStatus: true,
          reviewRemarks: true,
          uploadedAt: true,
          reviewedAt: true,
          reviewedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
      },
    }),
    prisma.adminActionLog.findMany({
      where: {
        targetType: AdminTargetType.NGO,
        targetId: ngoId,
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

  if (!ngo) {
    throw new AppError("NGO profile not found", 404);
  }

  return { ...ngo, verificationHistory };
}

async function getAdminNgoDocumentFile(ngoId, documentId) {
  const document = await prisma.ngoDocument.findFirst({
    where: {
      id: documentId,
      ngoId,
    },
    select: {
      storageKey: true,
      originalFileName: true,
      mimeType: true,
    },
  });

  if (!document) {
    throw new AppError("NGO document not found", 404);
  }

  const fileBuffer = await getPrivateObject(document.storageKey);

  if (!fileBuffer) {
    throw new AppError("Stored NGO document file not found", 404);
  }

  return {
    fileBuffer,
    originalFileName: document.originalFileName,
    mimeType: document.mimeType,
  };
}

async function reviewNgoDocument({
  adminId,
  ngoId,
  documentId,
  reviewStatus,
  remarks,
}) {
  return prisma.$transaction(async (transaction) => {
    const existingDocument = await transaction.ngoDocument.findFirst({
      where: {
        id: documentId,
        ngoId,
      },
      select: {
        id: true,
        reviewStatus: true,
      },
    });

    if (!existingDocument) {
      throw new AppError("NGO document not found", 404);
    }

    if (existingDocument.reviewStatus !== NgoDocumentReviewStatus.PENDING) {
      throw new AppError("This NGO document has already been reviewed", 409);
    }

    const reviewedDocument = await transaction.ngoDocument.update({
      where: {
        id: documentId,
      },
      data: {
        reviewStatus,
        reviewRemarks: remarks || null,
        reviewedAt: new Date(),
        reviewedById: adminId,
      },
      select: {
        id: true,
        documentType: true,
        originalFileName: true,
        reviewStatus: true,
        reviewRemarks: true,
        reviewedAt: true,
        reviewedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const action =
      reviewStatus === NgoDocumentReviewStatus.APPROVED
        ? AdminActionType.DOCUMENT_APPROVED
        : AdminActionType.DOCUMENT_REJECTED;

    await transaction.adminActionLog.create({
      data: {
        adminId,
        action,
        targetType: AdminTargetType.NGO_DOCUMENT,
        targetId: documentId,
        reason: remarks || null,
      },
    });

    return reviewedDocument;
  });
}

function approveNgoDocument(adminId, ngoId, documentId) {
  return reviewNgoDocument({
    adminId,
    ngoId,
    documentId,
    reviewStatus: NgoDocumentReviewStatus.APPROVED,
  });
}

function rejectNgoDocument(adminId, ngoId, documentId, remarks) {
  return reviewNgoDocument({
    adminId,
    ngoId,
    documentId,
    reviewStatus: NgoDocumentReviewStatus.REJECTED,
    remarks,
  });
}

async function reviewNgoVerification({
  adminId,
  ngoId,
  verificationStatus,
  remarks,
}) {
  return prisma.$transaction(async (transaction) => {
    const existingNgo = await transaction.ngoProfile.findUnique({
      where: {
        id: ngoId,
      },
      select: {
        id: true,
        userId: true,
        organizationName: true,
        verificationStatus: true,
        documents: {
          select: {
            documentType: true,
            reviewStatus: true,
          },
        },
      },
    });

    if (!existingNgo) {
      throw new AppError("NGO profile not found", 404);
    }

    if (existingNgo.verificationStatus !== NgoVerificationStatus.PENDING) {
      throw new AppError("This NGO verification has already been reviewed", 409);
    }

    if (verificationStatus === NgoVerificationStatus.APPROVED) {
      if (existingNgo.documents.length === 0) {
        throw new AppError(
          "The NGO must upload verification documents before approval",
          409,
        );
      }

      const hasApprovedRegistrationCertificate = existingNgo.documents.some(
        (document) =>
          document.documentType ===
            NgoDocumentType.REGISTRATION_CERTIFICATE &&
          document.reviewStatus === NgoDocumentReviewStatus.APPROVED,
      );

      if (!hasApprovedRegistrationCertificate) {
        throw new AppError(
          "An approved registration certificate is required",
          409,
        );
      }

      const hasUnapprovedDocument = existingNgo.documents.some(
        (document) =>
          document.reviewStatus !== NgoDocumentReviewStatus.APPROVED,
      );

      if (hasUnapprovedDocument) {
        throw new AppError(
          "Every uploaded NGO document must be approved first",
          409,
        );
      }
    }

    const reviewedAt = new Date();
    const approved = verificationStatus === NgoVerificationStatus.APPROVED;

    const reviewedNgo = await transaction.ngoProfile.update({
      where: {
        id: ngoId,
      },
      data: {
        verificationStatus,
        verificationRemarks: approved ? null : remarks,
        verifiedAt: approved ? reviewedAt : null,
        verifiedById: adminId,
      },
      select: {
        id: true,
        organizationName: true,
        registrationNumber: true,
        verificationStatus: true,
        verificationRemarks: true,
        verifiedAt: true,
        verifiedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    await transaction.adminActionLog.create({
      data: {
        adminId,
        action: approved
          ? AdminActionType.NGO_APPROVED
          : AdminActionType.NGO_REJECTED,
        targetType: AdminTargetType.NGO,
        targetId: ngoId,
        reason: approved ? null : remarks,
      },
    });

    await transaction.notification.create({
      data: {
        userId: existingNgo.userId,
        type: approved
          ? NotificationType.NGO_VERIFICATION_APPROVED
          : NotificationType.NGO_VERIFICATION_REJECTED,
        title: approved
          ? "NGO verification approved"
          : "NGO verification rejected",
        message: approved
          ? `${existingNgo.organizationName} has been verified successfully.`
          : `${existingNgo.organizationName} was not approved. Reason: ${remarks}`,
        relatedNgoId: ngoId,
      },
    });

    return reviewedNgo;
  });
}

function approveNgoVerification(adminId, ngoId) {
  return reviewNgoVerification({
    adminId,
    ngoId,
    verificationStatus: NgoVerificationStatus.APPROVED,
  });
}

function rejectNgoVerification(adminId, ngoId, remarks) {
  return reviewNgoVerification({
    adminId,
    ngoId,
    verificationStatus: NgoVerificationStatus.REJECTED,
    remarks,
  });
}

async function suspendNgoVerification(adminId, ngoId, remarks) {
  return prisma.$transaction(async (transaction) => {
    const existingNgo = await transaction.ngoProfile.findUnique({
      where: { id: ngoId },
      select: {
        id: true,
        userId: true,
        organizationName: true,
        verificationStatus: true,
      },
    });

    if (!existingNgo) {
      throw new AppError("NGO profile not found", 404);
    }

    if (existingNgo.verificationStatus !== NgoVerificationStatus.APPROVED) {
      throw new AppError("Only an approved NGO can be suspended", 409);
    }

    const suspendedNgo = await transaction.ngoProfile.update({
      where: { id: ngoId },
      data: {
        verificationStatus: NgoVerificationStatus.SUSPENDED,
        verificationRemarks: remarks,
        verifiedById: adminId,
      },
      select: {
        id: true,
        organizationName: true,
        registrationNumber: true,
        verificationStatus: true,
        verificationRemarks: true,
        verifiedAt: true,
      },
    });

    await transaction.session.updateMany({
      where: { userId: existingNgo.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await transaction.adminActionLog.create({
      data: {
        adminId,
        action: AdminActionType.NGO_SUSPENDED,
        targetType: AdminTargetType.NGO,
        targetId: ngoId,
        reason: remarks,
      },
    });
    await transaction.notification.create({
      data: {
        userId: existingNgo.userId,
        type: NotificationType.NGO_VERIFICATION_SUSPENDED,
        title: "NGO verification suspended",
        message: `${existingNgo.organizationName} was suspended. Reason: ${remarks}`,
        relatedNgoId: ngoId,
      },
    });

    return suspendedNgo;
  });
}

async function restoreNgoVerification(adminId, ngoId, remarks) {
  return prisma.$transaction(async (transaction) => {
    const existingNgo = await transaction.ngoProfile.findUnique({
      where: { id: ngoId },
      select: {
        id: true,
        userId: true,
        organizationName: true,
        verificationStatus: true,
      },
    });

    if (!existingNgo) throw new AppError("NGO profile not found", 404);
    if (existingNgo.verificationStatus !== NgoVerificationStatus.SUSPENDED) {
      throw new AppError("Only a suspended NGO can be restored", 409);
    }

    const restoredNgo = await transaction.ngoProfile.update({
      where: { id: ngoId },
      data: {
        verificationStatus: NgoVerificationStatus.APPROVED,
        verificationRemarks: null,
        verifiedAt: new Date(),
        verifiedById: adminId,
      },
      select: {
        id: true,
        organizationName: true,
        registrationNumber: true,
        verificationStatus: true,
        verificationRemarks: true,
        verifiedAt: true,
      },
    });

    await transaction.adminActionLog.create({
      data: {
        adminId,
        action: AdminActionType.NGO_APPROVED,
        targetType: AdminTargetType.NGO,
        targetId: ngoId,
        reason: `Verification restored: ${remarks}`,
      },
    });
    await transaction.notification.create({
      data: {
        userId: existingNgo.userId,
        type: NotificationType.NGO_VERIFICATION_APPROVED,
        title: "NGO verification restored",
        message: `${existingNgo.organizationName} can use its verified NGO workspace again. Note: ${remarks}`,
        relatedNgoId: ngoId,
      },
    });

    return restoredNgo;
  });
}

export {
  listAdminNgos,
  getAdminNgoDetails,
  getAdminNgoDocumentFile,
  approveNgoDocument,
  rejectNgoDocument,
  approveNgoVerification,
  rejectNgoVerification,
  restoreNgoVerification,
  suspendNgoVerification,
};
