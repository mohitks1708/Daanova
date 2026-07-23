import { z } from "zod";
import {
  DonationDeliveryMethod,
  DonationItemCondition,
  DonationOfferStatus,
} from "../generated/prisma/enums.ts";

const createDonorOfferSchema = z
  .object({
    requirementId: z.uuid("Requirement ID must be a valid UUID"),
    quantityOffered: z
      .number()
      .int("Offered quantity must be a whole number")
      .min(1, "Offered quantity must be at least 1")
      .max(1000000, "Offered quantity must not exceed 1,000,000"),
    itemCondition: z.enum(Object.values(DonationItemCondition), {
      error: "Select a valid item condition",
    }),
    itemDescription: z
      .string()
      .trim()
      .min(5, "Item description must contain at least 5 characters")
      .max(1000, "Item description must not exceed 1000 characters"),
    donorMessage: z
      .string()
      .trim()
      .max(500, "Donor message must not exceed 500 characters")
      .optional(),
    deliveryMethod: z.enum(Object.values(DonationDeliveryMethod), {
      error: "Select a valid delivery method",
    }),
    pickupAddress: z
      .string()
      .trim()
      .min(5, "Pickup address must contain at least 5 characters")
      .max(300, "Pickup address must not exceed 300 characters")
      .optional(),
  })
  .superRefine((data, context) => {
    if (
      data.deliveryMethod === DonationDeliveryMethod.NGO_PICKUP &&
      !data.pickupAddress
    ) {
      context.addIssue({
        code: "custom",
        path: ["pickupAddress"],
        message: "Pickup address is required when the NGO will collect items",
      });
    }
  });

const donorOfferListQuerySchema = z.object({
  status: z
    .enum(Object.values(DonationOfferStatus), {
      error: "Select a valid donation-offer status",
    })
    .optional(),
  search: z
    .string()
    .trim()
    .min(2, "Search must contain at least 2 characters")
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

const donorOfferIdParamsSchema = z.object({
  offerId: z.uuid("Donation offer ID must be a valid UUID"),
});

export {
  createDonorOfferSchema,
  donorOfferIdParamsSchema,
  donorOfferListQuerySchema,
};
