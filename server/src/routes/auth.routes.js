import { Router } from "express";
import validate from "../middleware/validate.js";
import authenticate from "../middleware/authenticate.js";
import { loginRateLimiter } from "../middleware/auth-rate-limit.js";
import {
  donorRegistrationSchema,
  loginSchema,
  ngoRegistrationSchema,
} from "../validators/auth.validator.js";
import {
  getCurrentUserController,
  loginController,
  logoutController,
  registerDonorController,
  registerNgoController,
} from "../controllers/auth.controller.js";

const router = Router();

router.post(
  "/register/donor",
  validate(donorRegistrationSchema),
  registerDonorController,
);

router.post(
  "/register/ngo",
  validate(ngoRegistrationSchema),
  registerNgoController,
);

router.post(
  "/login",
  loginRateLimiter,
  validate(loginSchema),
  loginController,
);
router.get("/me", authenticate, getCurrentUserController);
router.post("/logout", authenticate, logoutController);

export default router;
