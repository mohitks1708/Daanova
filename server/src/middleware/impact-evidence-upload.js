import multer from "multer";
import AppError from "../utils/app-error.js";

const MAX_EVIDENCE_SIZE = 5 * 1024 * 1024;
const allowedMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const impactEvidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_EVIDENCE_SIZE,
    files: 1,
  },
  fileFilter(_request, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(
        new AppError("Only PDF, JPEG, and PNG evidence files are allowed", 400),
      );
    }

    callback(null, true);
  },
});

export { impactEvidenceUpload };
