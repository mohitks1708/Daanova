import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import {
  closeNgoRequirementController,
  createNgoRequirementController,
  getNgoRequirementController,
  listNgoRequirementsController,
  updateNgoRequirementController,
} from "../controllers/ngo-requirement.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import validate from "../middleware/validate.js";
import {
  createNgoRequirementSchema,
  ngoRequirementIdParamsSchema,
  ngoRequirementListQuerySchema,
  updateNgoRequirementSchema,
} from "../validators/ngo-requirement.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles(UserRole.NGO));

router.get(
  "/",
  validate(ngoRequirementListQuerySchema, "query"),
  listNgoRequirementsController,
);

router.post(
  "/",
  validate(createNgoRequirementSchema),
  createNgoRequirementController,
);

router.patch(
  "/:requirementId/close",
  validate(ngoRequirementIdParamsSchema, "params"),
  closeNgoRequirementController,
);

router.get(
  "/:requirementId",
  validate(ngoRequirementIdParamsSchema, "params"),
  getNgoRequirementController,
);

router.patch(
  "/:requirementId",
  validate(ngoRequirementIdParamsSchema, "params"),
  validate(updateNgoRequirementSchema),
  updateNgoRequirementController,
);

export default router;
