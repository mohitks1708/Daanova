import { Router } from "express";
import { getImpactEvidenceFileController } from "../controllers/impact-report.controller.js";
import authenticate from "../middleware/authenticate.js";
import validate from "../middleware/validate.js";
import { impactEvidenceIdParamsSchema } from "../validators/impact-report.validator.js";

const router = Router();

router.get(
  "/:evidenceId/file",
  authenticate,
  validate(impactEvidenceIdParamsSchema, "params"),
  getImpactEvidenceFileController,
);

export default router;
