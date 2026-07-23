import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import {
  acceptNgoOfferController,
  confirmNgoOfferReceivedController,
  getNgoOfferController,
  listNgoOffersController,
  markNgoOfferInProgressController,
  rejectNgoOfferController,
} from "../controllers/ngo-offer.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import validate from "../middleware/validate.js";
import {
  acceptNgoOfferSchema,
  ngoOfferIdParamsSchema,
  ngoOfferListQuerySchema,
  rejectNgoOfferSchema,
} from "../validators/ngo-offer.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles(UserRole.NGO));

router.get(
  "/",
  validate(ngoOfferListQuerySchema, "query"),
  listNgoOffersController,
);

router.patch(
  "/:offerId/accept",
  validate(ngoOfferIdParamsSchema, "params"),
  validate(acceptNgoOfferSchema),
  acceptNgoOfferController,
);

router.patch(
  "/:offerId/reject",
  validate(ngoOfferIdParamsSchema, "params"),
  validate(rejectNgoOfferSchema),
  rejectNgoOfferController,
);

router.patch(
  "/:offerId/in-progress",
  validate(ngoOfferIdParamsSchema, "params"),
  markNgoOfferInProgressController,
);

router.patch(
  "/:offerId/received",
  validate(ngoOfferIdParamsSchema, "params"),
  confirmNgoOfferReceivedController,
);

router.get(
  "/:offerId",
  validate(ngoOfferIdParamsSchema, "params"),
  getNgoOfferController,
);

export default router;
