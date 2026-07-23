import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import {
  listNgoDocumentsController,
  uploadNgoDocumentController,
} from "../controllers/ngo-document.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import { ngoDocumentUpload } from "../middleware/ngo-document-upload.js";
import { uploadRateLimiter } from "../middleware/upload-rate-limit.js";
import { validateFileSignature } from "../middleware/validate-file-signature.js";
import validate from "../middleware/validate.js";
import { ngoDocumentSchema } from "../validators/ngo-document.validator.js";

const router = Router();

router.get(
  "/",
  authenticate,
  authorizeRoles(UserRole.NGO),
  listNgoDocumentsController,
);

router.post(
  "/",
  authenticate,
  authorizeRoles(UserRole.NGO),
  uploadRateLimiter,
  ngoDocumentUpload.single("document"),
  validateFileSignature,
  validate(ngoDocumentSchema),
  uploadNgoDocumentController,
);

export default router;
