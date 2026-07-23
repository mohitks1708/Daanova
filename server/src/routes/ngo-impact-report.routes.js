import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import {
  createImpactReportController,
  deleteImpactEvidenceController,
  getNgoImpactReportController,
  publishImpactReportController,
  updateImpactReportController,
  uploadImpactEvidenceController,
} from "../controllers/impact-report.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import { impactEvidenceUpload } from "../middleware/impact-evidence-upload.js";
import { uploadRateLimiter } from "../middleware/upload-rate-limit.js";
import { validateFileSignature } from "../middleware/validate-file-signature.js";
import validate from "../middleware/validate.js";
import {
  createImpactReportSchema,
  impactEvidenceSchema,
  impactOfferIdParamsSchema,
  impactReportEvidenceParamsSchema,
  impactReportIdParamsSchema,
  updateImpactReportSchema,
} from "../validators/impact-report.validator.js";

const offerImpactRouter = Router();
const impactReportRouter = Router();

offerImpactRouter.use(authenticate, authorizeRoles(UserRole.NGO));
impactReportRouter.use(authenticate, authorizeRoles(UserRole.NGO));

offerImpactRouter.post(
  "/:offerId/impact-report",
  validate(impactOfferIdParamsSchema, "params"),
  validate(createImpactReportSchema),
  createImpactReportController,
);

offerImpactRouter.get(
  "/:offerId/impact-report",
  validate(impactOfferIdParamsSchema, "params"),
  getNgoImpactReportController,
);

impactReportRouter.patch(
  "/:reportId",
  validate(impactReportIdParamsSchema, "params"),
  validate(updateImpactReportSchema),
  updateImpactReportController,
);

impactReportRouter.post(
  "/:reportId/evidence",
  validate(impactReportIdParamsSchema, "params"),
  uploadRateLimiter,
  impactEvidenceUpload.single("evidence"),
  validateFileSignature,
  validate(impactEvidenceSchema),
  uploadImpactEvidenceController,
);

impactReportRouter.delete(
  "/:reportId/evidence/:evidenceId",
  validate(impactReportEvidenceParamsSchema, "params"),
  deleteImpactEvidenceController,
);

impactReportRouter.patch(
  "/:reportId/publish",
  validate(impactReportIdParamsSchema, "params"),
  publishImpactReportController,
);

export { impactReportRouter, offerImpactRouter };
