import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import {
  approveNgoDocumentController,
  approveNgoVerificationController,
  getAdminNgoDocumentFileController,
  getAdminNgoDetailsController,
  listAdminNgosController,
  rejectNgoDocumentController,
  rejectNgoVerificationController,
  restoreNgoVerificationController,
  suspendNgoVerificationController,
} from "../controllers/admin-ngo.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import validate from "../middleware/validate.js";
import {
  adminNgoDocumentParamsSchema,
  adminNgoIdParamsSchema,
  adminNgoListQuerySchema,
  rejectNgoDocumentSchema,
  rejectNgoVerificationSchema,
  suspendNgoVerificationSchema,
} from "../validators/admin-ngo.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles(UserRole.ADMIN));

router.get(
  "/",
  validate(adminNgoListQuerySchema, "query"),
  listAdminNgosController,
);

router.get(
  "/:ngoId/documents/:documentId/file",
  validate(adminNgoDocumentParamsSchema, "params"),
  getAdminNgoDocumentFileController,
);

router.patch(
  "/:ngoId/documents/:documentId/approve",
  validate(adminNgoDocumentParamsSchema, "params"),
  approveNgoDocumentController,
);

router.patch(
  "/:ngoId/documents/:documentId/reject",
  validate(adminNgoDocumentParamsSchema, "params"),
  validate(rejectNgoDocumentSchema),
  rejectNgoDocumentController,
);

router.patch(
  "/:ngoId/approve",
  validate(adminNgoIdParamsSchema, "params"),
  approveNgoVerificationController,
);

router.patch(
  "/:ngoId/reject",
  validate(adminNgoIdParamsSchema, "params"),
  validate(rejectNgoVerificationSchema),
  rejectNgoVerificationController,
);

router.patch(
  "/:ngoId/suspend",
  validate(adminNgoIdParamsSchema, "params"),
  validate(suspendNgoVerificationSchema),
  suspendNgoVerificationController,
);

router.patch(
  "/:ngoId/restore",
  validate(adminNgoIdParamsSchema, "params"),
  validate(suspendNgoVerificationSchema),
  restoreNgoVerificationController,
);

router.get(
  "/:ngoId",
  validate(adminNgoIdParamsSchema, "params"),
  getAdminNgoDetailsController,
);

export default router;
