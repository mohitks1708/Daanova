import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import {
  cancelDonorOfferController,
  createDonorOfferController,
  getDonorOfferController,
  listDonorOffersController,
} from "../controllers/donor-offer.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import validate from "../middleware/validate.js";
import {
  createDonorOfferSchema,
  donorOfferIdParamsSchema,
  donorOfferListQuerySchema,
} from "../validators/donor-offer.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles(UserRole.DONOR));

router.get(
  "/",
  validate(donorOfferListQuerySchema, "query"),
  listDonorOffersController,
);

router.post(
  "/",
  validate(createDonorOfferSchema),
  createDonorOfferController,
);

router.patch(
  "/:offerId/cancel",
  validate(donorOfferIdParamsSchema, "params"),
  cancelDonorOfferController,
);

router.get(
  "/:offerId",
  validate(donorOfferIdParamsSchema, "params"),
  getDonorOfferController,
);

export default router;
