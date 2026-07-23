import { z } from "zod";
import { NgoCategory } from "../generated/prisma/enums.ts";

const publicNgoListQuerySchema = z.object({
  category: z.enum(Object.values(NgoCategory)).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  state: z.string().trim().min(2).max(100).optional(),
  search: z.string().trim().min(2).max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const publicNgoIdParamsSchema = z.object({
  ngoId: z.uuid("NGO ID must be a valid UUID"),
});

export { publicNgoIdParamsSchema, publicNgoListQuerySchema };
