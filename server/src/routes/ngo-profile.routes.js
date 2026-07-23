import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import {
  createNgoProfileController,
  getNgoProfileController,
} from "../controllers/ngo-profile.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import validate from "../middleware/validate.js";
import { ngoProfileSchema } from "../validators/ngo-profile.validator.js";

const router = Router();

router.get(
  "/",
  authenticate,
  authorizeRoles(UserRole.NGO),
  getNgoProfileController,
);

router.post(
  "/",
  authenticate,
  authorizeRoles(UserRole.NGO),
  validate(ngoProfileSchema),
  createNgoProfileController,
);

export default router;
