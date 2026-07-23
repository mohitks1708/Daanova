import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import { getDonorImpactReportController } from "../controllers/impact-report.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import validate from "../middleware/validate.js";
import { impactOfferIdParamsSchema } from "../validators/impact-report.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles(UserRole.DONOR));

router.get(
  "/:offerId/impact-report",
  validate(impactOfferIdParamsSchema, "params"),
  getDonorImpactReportController,
);

export default router;
