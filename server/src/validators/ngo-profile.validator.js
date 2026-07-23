import { z } from "zod";
import { NgoCategory } from "../generated/prisma/enums.ts";

const currentYear = new Date().getFullYear();

const ngoProfileSchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(2, "Organization name must contain at least 2 characters")
    .max(150, "Organization name must not exceed 150 characters"),
  registrationNumber: z
    .string()
    .trim()
    .min(2, "Registration number must contain at least 2 characters")
    .max(100, "Registration number must not exceed 100 characters"),
  yearEstablished: z
    .number()
    .int("Establishment year must be a whole number")
    .min(1800, "Establishment year cannot be earlier than 1800")
    .max(currentYear, `Establishment year cannot be later than ${currentYear}`)
    .optional(),
  category: z.enum(Object.values(NgoCategory), {
    error: "Select a valid NGO category",
  }),
  description: z
    .string()
    .trim()
    .max(2000, "Description must not exceed 2000 characters")
    .optional(),
  address: z
    .string()
    .trim()
    .min(5, "Address must contain at least 5 characters")
    .max(300, "Address must not exceed 300 characters"),
  city: z
    .string()
    .trim()
    .min(2, "City must contain at least 2 characters")
    .max(100, "City must not exceed 100 characters"),
  state: z
    .string()
    .trim()
    .min(2, "State must contain at least 2 characters")
    .max(100, "State must not exceed 100 characters"),
  websiteUrl: z
    .string()
    .trim()
    .url("Enter a valid website URL")
    .max(200, "Website URL must not exceed 200 characters")
    .optional(),
});

export { ngoProfileSchema };
