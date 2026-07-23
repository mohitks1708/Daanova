import { Router } from "express";
import {
  getPublicNgoController,
  getPublicPlatformStatsController,
  listPublicNgosController,
} from "../controllers/public-ngo.controller.js";
import validate from "../middleware/validate.js";
import {
  publicNgoIdParamsSchema,
  publicNgoListQuerySchema,
} from "../validators/public-ngo.validator.js";

const router = Router();

router.get(
  "/",
  validate(publicNgoListQuerySchema, "query"),
  listPublicNgosController,
);
router.get("/stats", getPublicPlatformStatsController);
router.get(
  "/:ngoId",
  validate(publicNgoIdParamsSchema, "params"),
  getPublicNgoController,
);

export default router;
