import { randomUUID } from "node:crypto";
import path from "node:path";
import prisma from "../lib/prisma.js";
import {
  deletePrivateObject,
  putPrivateObject,
} from "../lib/private-storage.js";
import AppError from "../utils/app-error.js";

const fileExtensions = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

const ngoDocumentSelect = {
  id: true,
  documentType: true,
  originalFileName: true,
  mimeType: true,
  fileSize: true,
  reviewStatus: true,
  reviewRemarks: true,
  uploadedAt: true,
  reviewedAt: true,
};

async function findNgoProfileId(userId) {
  const ngoProfile = await prisma.ngoProfile.findUnique({
    where: {
      userId,
    },
    select: {
      id: true,
    },
  });

  if (!ngoProfile) {
    throw new AppError("Create your NGO profile before uploading documents", 404);
  }

  return ngoProfile.id;
}

async function uploadNgoDocument(userId, documentType, file) {
  const ngoId = await findNgoProfileId(userId);
  const fileExtension = fileExtensions[file.mimetype];
  const storageKey = path.posix.join(
    "ngo-documents",
    `${randomUUID()}.${fileExtension}`,
  );
  await putPrivateObject({
    storageKey,
    body: file.buffer,
    contentType: file.mimetype,
  });

  try {
    return await prisma.ngoDocument.create({
      data: {
        ngoId,
        documentType,
        storageKey,
        originalFileName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
      },
      select: ngoDocumentSelect,
    });
  } catch (error) {
    await deletePrivateObject(storageKey).catch(() => {});
    throw error;
  }
}

async function listNgoDocuments(userId) {
  const ngoId = await findNgoProfileId(userId);

  return prisma.ngoDocument.findMany({
    where: {
      ngoId,
    },
    orderBy: {
      uploadedAt: "desc",
    },
    select: ngoDocumentSelect,
  });
}

export { uploadNgoDocument, listNgoDocuments };
