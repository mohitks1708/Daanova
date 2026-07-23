import { z } from "zod";
import {
  RequirementCategory,
  RequirementUrgency,
} from "../generated/prisma/enums.ts";

const publicRequirementListQuerySchema = z.object({
  category: z
    .enum(Object.values(RequirementCategory), {
      error: "Select a valid requirement category",
    })
    .optional(),
  urgency: z
    .enum(Object.values(RequirementUrgency), {
      error: "Select a valid urgency level",
    })
    .optional(),
  city: z
    .string()
    .trim()
    .min(2, "City filter must contain at least 2 characters")
    .max(100, "City filter must not exceed 100 characters")
    .optional(),
  state: z
    .string()
    .trim()
    .min(2, "State filter must contain at least 2 characters")
    .max(100, "State filter must not exceed 100 characters")
    .optional(),
  search: z
    .string()
    .trim()
    .min(2, "Search must contain at least 2 characters")
    .max(100, "Search must not exceed 100 characters")
    .optional(),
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
});

const publicRequirementIdParamsSchema = z.object({
  requirementId: z.uuid("Requirement ID must be a valid UUID"),
});

export {
  publicRequirementIdParamsSchema,
  publicRequirementListQuerySchema,
};
