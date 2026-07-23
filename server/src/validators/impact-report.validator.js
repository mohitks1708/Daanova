import { z } from "zod";
import { ImpactEvidenceType } from "../generated/prisma/enums.ts";

const usageTitleSchema = z
  .string()
  .trim()
  .min(5, "Usage title must contain at least 5 characters")
  .max(150, "Usage title must not exceed 150 characters");

const usageSummarySchema = z
  .string()
  .trim()
  .min(20, "Usage summary must contain at least 20 characters")
  .max(3000, "Usage summary must not exceed 3000 characters");

const usageLocationSchema = z
  .string()
  .trim()
  .min(3, "Usage location must contain at least 3 characters")
  .max(200, "Usage location must not exceed 200 characters");

const beneficiaryDetailsSchema = z
  .string()
  .trim()
  .max(1000, "Beneficiary details must not exceed 1000 characters")
  .optional();

const beneficiariesCountSchema = z
  .number()
  .int("Beneficiary count must be a whole number")
  .min(1, "Beneficiary count must be at least 1")
  .max(10000000, "Beneficiary count is too large")
  .optional();

const usedAtSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Enter a valid usage date",
  })
  .transform((value) => new Date(value))
  .refine((value) => value.getTime() <= Date.now(), {
    message: "Usage date cannot be in the future",
  });

const createImpactReportSchema = z.object({
  usageTitle: usageTitleSchema,
  usageSummary: usageSummarySchema,
  usageLocation: usageLocationSchema,
  beneficiaryDetails: beneficiaryDetailsSchema,
  beneficiariesCount: beneficiariesCountSchema,
  usedAt: usedAtSchema,
});

const updateImpactReportSchema = z
  .object({
    usageTitle: usageTitleSchema.optional(),
    usageSummary: usageSummarySchema.optional(),
    usageLocation: usageLocationSchema.optional(),
    beneficiaryDetails: beneficiaryDetailsSchema,
    beneficiariesCount: beneficiariesCountSchema,
    usedAt: usedAtSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

const impactEvidenceSchema = z.object({
  evidenceType: z.enum(Object.values(ImpactEvidenceType), {
    error: "Select a valid evidence type",
  }),
});

const impactOfferIdParamsSchema = z.object({
  offerId: z.uuid("Donation offer ID must be a valid UUID"),
});

const impactReportIdParamsSchema = z.object({
  reportId: z.uuid("Impact report ID must be a valid UUID"),
});

const impactReportEvidenceParamsSchema = z.object({
  reportId: z.uuid("Impact report ID must be a valid UUID"),
  evidenceId: z.uuid("Evidence ID must be a valid UUID"),
});

const impactEvidenceIdParamsSchema = z.object({
  evidenceId: z.uuid("Evidence ID must be a valid UUID"),
});

export {
  createImpactReportSchema,
  impactEvidenceIdParamsSchema,
  impactEvidenceSchema,
  impactOfferIdParamsSchema,
  impactReportEvidenceParamsSchema,
  impactReportIdParamsSchema,
  updateImpactReportSchema,
};
