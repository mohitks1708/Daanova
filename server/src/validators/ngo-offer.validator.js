import { z } from "zod";
import { DonationOfferStatus } from "../generated/prisma/enums.ts";

const ngoOfferIdParamsSchema = z.object({
  offerId: z.uuid("Donation offer ID must be a valid UUID"),
});

const ngoOfferListQuerySchema = z.object({
  requirementId: z
    .uuid("Requirement ID must be a valid UUID")
    .optional(),
  status: z
    .enum(Object.values(DonationOfferStatus), {
      error: "Select a valid donation-offer status",
    })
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

const acceptNgoOfferSchema = z.object({
  remarks: z
    .string()
    .trim()
    .max(1000, "Remarks must not exceed 1000 characters")
    .optional(),
});

const rejectNgoOfferSchema = z.object({
  remarks: z
    .string()
    .trim()
    .min(5, "Rejection remarks must contain at least 5 characters")
    .max(1000, "Rejection remarks must not exceed 1000 characters"),
});

export {
  acceptNgoOfferSchema,
  ngoOfferIdParamsSchema,
  ngoOfferListQuerySchema,
  rejectNgoOfferSchema,
};
