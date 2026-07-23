import { z } from "zod";
import {
  AccountStatus,
  RequirementCategory,
  RequirementStatus,
  UserRole,
} from "../generated/prisma/enums.ts";

const paginationFields = {
  page: z.coerce
    .number()
    .int("Page must be a whole number")
    .min(1, "Page must be at least 1")
    .default(1),
  limit: z.coerce
    .number()
    .int("Limit must be a whole number")
    .min(1, "Limit must be at least 1")
    .max(100, "Limit must not exceed 100")
    .default(20),
};

const adminUserListQuerySchema = z.object({
  role: z
    .enum(Object.values(UserRole), {
      error: "Select a valid user role",
    })
    .optional(),
  accountStatus: z
    .enum(Object.values(AccountStatus), {
      error: "Select a valid account status",
    })
    .optional(),
  search: z
    .string()
    .trim()
    .min(2, "Search must contain at least 2 characters")
    .max(100, "Search must not exceed 100 characters")
    .optional(),
  ...paginationFields,
});

const adminUserIdParamsSchema = z.object({
  userId: z.uuid("User ID must be a valid UUID"),
});

const adminRequirementListQuerySchema = z.object({
  status: z
    .enum(Object.values(RequirementStatus), {
      error: "Select a valid requirement status",
    })
    .optional(),
  category: z
    .enum(Object.values(RequirementCategory), {
      error: "Select a valid requirement category",
    })
    .optional(),
  ngoId: z.uuid("NGO ID must be a valid UUID").optional(),
  search: z
    .string()
    .trim()
    .min(2, "Search must contain at least 2 characters")
    .max(100, "Search must not exceed 100 characters")
    .optional(),
  ...paginationFields,
});

const adminRequirementIdParamsSchema = z.object({
  requirementId: z.uuid("Requirement ID must be a valid UUID"),
});

const adminActionReasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Reason must contain at least 5 characters")
    .max(1000, "Reason must not exceed 1000 characters"),
});

export {
  adminActionReasonSchema,
  adminRequirementIdParamsSchema,
  adminRequirementListQuerySchema,
  adminUserIdParamsSchema,
  adminUserListQuerySchema,
};
