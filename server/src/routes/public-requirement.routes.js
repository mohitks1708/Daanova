import { Router } from "express";
import {
  getPublicRequirementController,
  listPublicRequirementsController,
} from "../controllers/public-requirement.controller.js";
import validate from "../middleware/validate.js";
import {
  publicRequirementIdParamsSchema,
  publicRequirementListQuerySchema,
} from "../validators/public-requirement.validator.js";

const router = Router();

router.get(
  "/",
  validate(publicRequirementListQuerySchema, "query"),
  listPublicRequirementsController,
);

router.get(
  "/:requirementId",
  validate(publicRequirementIdParamsSchema, "params"),
  getPublicRequirementController,
);

export default router;
