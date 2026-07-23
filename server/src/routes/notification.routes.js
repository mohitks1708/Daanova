import { Router } from "express";
import {
  listNotificationsController,
  markAllNotificationsAsReadController,
  markNotificationAsReadController,
} from "../controllers/notification.controller.js";
import authenticate from "../middleware/authenticate.js";
import validate from "../middleware/validate.js";
import {
  notificationIdParamsSchema,
  notificationListQuerySchema,
} from "../validators/notification.validator.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate(notificationListQuerySchema, "query"),
  listNotificationsController,
);

router.patch("/read-all", markAllNotificationsAsReadController);

router.patch(
  "/:notificationId/read",
  validate(notificationIdParamsSchema, "params"),
  markNotificationAsReadController,
);

export default router;
