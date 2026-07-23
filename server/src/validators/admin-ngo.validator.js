import { z } from "zod";
import {
  NgoCategory,
  NgoVerificationStatus,
} from "../generated/prisma/enums.ts";

const optionalDateSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date")
  .transform((value) => new Date(value))
  .optional();

const adminNgoListQuerySchema = z.object({
  status: z
    .union([
      z.enum(Object.values(NgoVerificationStatus), {
        error: "Select a valid NGO verification status",
      }),
      z.literal("ALL"),
    ])
    .default(NgoVerificationStatus.PENDING),
  category: z
    .enum(Object.values(NgoCategory), {
      error: "Select a valid NGO category",
    })
    .optional(),
  state: z.string().trim().max(100).optional(),
  dateFrom: optionalDateSchema,
  dateTo: optionalDateSchema,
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
  search: z
    .string()
    .trim()
    .max(100, "Search must not exceed 100 characters")
    .optional(),
});

const adminNgoIdParamsSchema = z.object({
  ngoId: z.uuid("NGO ID must be a valid UUID"),
});

const adminNgoDocumentParamsSchema = z.object({
  ngoId: z.uuid("NGO ID must be a valid UUID"),
  documentId: z.uuid("Document ID must be a valid UUID"),
});

const rejectNgoDocumentSchema = z.object({
  remarks: z
    .string()
    .trim()
    .min(5, "Rejection remarks must contain at least 5 characters")
    .max(1000, "Rejection remarks must not exceed 1000 characters"),
});

const rejectNgoVerificationSchema = z.object({
  remarks: z
    .string()
    .trim()
    .min(5, "Rejection remarks must contain at least 5 characters")
    .max(1000, "Rejection remarks must not exceed 1000 characters"),
});

const suspendNgoVerificationSchema = rejectNgoVerificationSchema;

export {
  adminNgoListQuerySchema,
  adminNgoIdParamsSchema,
  adminNgoDocumentParamsSchema,
  rejectNgoDocumentSchema,
  rejectNgoVerificationSchema,
  suspendNgoVerificationSchema,
};
