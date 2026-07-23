import { Router } from "express";
import { UserRole } from "../generated/prisma/enums.ts";
import {
  closeAdminRequirementController,
  getAdminDashboardController,
  getAdminRequirementController,
  getAdminUserController,
  listAdminRequirementsController,
  listAdminUsersController,
  reactivateAdminUserController,
  suspendAdminUserController,
} from "../controllers/admin-operations.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRoles from "../middleware/authorize-roles.js";
import validate from "../middleware/validate.js";
import {
  adminActionReasonSchema,
  adminRequirementIdParamsSchema,
  adminRequirementListQuerySchema,
  adminUserIdParamsSchema,
  adminUserListQuerySchema,
} from "../validators/admin-operations.validator.js";

const router = Router();

router.use(authenticate, authorizeRoles(UserRole.ADMIN));

router.get("/dashboard", getAdminDashboardController);

router.get(
  "/users",
  validate(adminUserListQuerySchema, "query"),
  listAdminUsersController,
);

router.patch(
  "/users/:userId/suspend",
  validate(adminUserIdParamsSchema, "params"),
  validate(adminActionReasonSchema),
  suspendAdminUserController,
);

router.patch(
  "/users/:userId/reactivate",
  validate(adminUserIdParamsSchema, "params"),
  validate(adminActionReasonSchema),
  reactivateAdminUserController,
);

router.get(
  "/users/:userId",
  validate(adminUserIdParamsSchema, "params"),
  getAdminUserController,
);

router.get(
  "/requirements",
  validate(adminRequirementListQuerySchema, "query"),
  listAdminRequirementsController,
);

router.patch(
  "/requirements/:requirementId/close",
  validate(adminRequirementIdParamsSchema, "params"),
  validate(adminActionReasonSchema),
  closeAdminRequirementController,
);

router.get(
  "/requirements/:requirementId",
  validate(adminRequirementIdParamsSchema, "params"),
  getAdminRequirementController,
);

export default router;
