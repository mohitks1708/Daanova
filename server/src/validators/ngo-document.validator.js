import { z } from "zod";
import { NgoDocumentType } from "../generated/prisma/enums.ts";

const ngoDocumentSchema = z.object({
  documentType: z.enum(Object.values(NgoDocumentType), {
    error: "Select a valid document type",
  }),
});

export { ngoDocumentSchema };
