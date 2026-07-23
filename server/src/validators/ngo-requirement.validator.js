import { z } from "zod";
import {
  RequirementCategory,
  RequirementStatus,
  RequirementUrgency,
} from "../generated/prisma/enums.ts";

const titleSchema = z
  .string()
  .trim()
  .min(5, "Title must contain at least 5 characters")
  .max(150, "Title must not exceed 150 characters");

const descriptionSchema = z
  .string()
  .trim()
  .min(10, "Description must contain at least 10 characters")
  .max(2000, "Description must not exceed 2000 characters");

const quantitySchema = z
  .number()
  .int("Quantity must be a whole number")
  .min(1, "Quantity must be at least 1")
  .max(1000000, "Quantity must not exceed 1,000,000");

const unitSchema = z
  .string()
  .trim()
  .min(1, "Unit is required")
  .max(40, "Unit must not exceed 40 characters");

const deadlineSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Enter a valid deadline",
  })
  .transform((value) => new Date(value))
  .refine((value) => value.getTime() > Date.now(), {
    message: "Deadline must be in the future",
  })
  .nullable()
  .optional();

const deliveryAddressSchema = z
  .string()
  .trim()
  .min(5, "Delivery address must contain at least 5 characters")
  .max(300, "Delivery address must not exceed 300 characters");

const locationSchema = z
  .string()
  .trim()
  .min(2, "Location must contain at least 2 characters")
  .max(100, "Location must not exceed 100 characters");

const createNgoRequirementSchema = z.object({
  title: titleSchema,
  category: z.enum(Object.values(RequirementCategory), {
    error: "Select a valid requirement category",
  }),
  description: descriptionSchema,
  quantityNeeded: quantitySchema,
  unit: unitSchema,
  urgency: z
    .enum(Object.values(RequirementUrgency), {
      error: "Select a valid urgency level",
    })
    .default(RequirementUrgency.MEDIUM),
  deadline: deadlineSchema,
  deliveryAddress: deliveryAddressSchema,
  city: locationSchema,
  state: locationSchema,
});

const updateNgoRequirementSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    quantityNeeded: quantitySchema.optional(),
    unit: unitSchema.optional(),
    urgency: z
      .enum(Object.values(RequirementUrgency), {
        error: "Select a valid urgency level",
      })
      .optional(),
    deadline: deadlineSchema,
    deliveryAddress: deliveryAddressSchema.optional(),
    city: locationSchema.optional(),
    state: locationSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

const ngoRequirementIdParamsSchema = z.object({
  requirementId: z.uuid("Requirement ID must be a valid UUID"),
});

const ngoRequirementListQuerySchema = z.object({
  status: z
    .enum(Object.values(RequirementStatus), {
      error: "Select a valid requirement status",
    })
    .optional(),
  search: z
    .string()
    .trim()
    .max(100, "Search must not exceed 100 characters")
    .optional(),
  sort: z.enum(["NEWEST", "OLDEST"]).default("NEWEST"),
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

export {
  createNgoRequirementSchema,
  ngoRequirementIdParamsSchema,
  ngoRequirementListQuerySchema,
  updateNgoRequirementSchema,
};
