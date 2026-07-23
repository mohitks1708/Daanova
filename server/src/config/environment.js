import { z } from "zod";

const environmentSchema = z.object({
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, "DATABASE_URL is required")
    .refine(
      (value) => value.startsWith("postgresql://") || value.startsWith("postgres://"),
      "DATABASE_URL must be a PostgreSQL connection URL",
    ),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  CLIENT_ORIGINS: z.string().trim().optional(),
  CLIENT_URL: z.string().trim().optional(),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  PRIVATE_STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  S3_BUCKET: z.string().trim().optional(),
  S3_REGION: z.string().trim().optional(),
  S3_ENDPOINT: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().url().optional(),
  ),
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

function parseAllowedOrigins(value) {
  return value.split(",").map((entry) => {
    const origin = new URL(entry.trim());

    if (!["http:", "https:"].includes(origin.protocol) || origin.origin !== entry.trim()) {
      throw new Error(`Invalid client origin: ${entry.trim()}`);
    }

    return origin.origin;
  });
}

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  const messages = result.error.issues.map(
    (issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`,
  );
  throw new Error(`Server configuration is invalid:\n- ${messages.join("\n- ")}`);
}

const rawOrigins =
  result.data.CLIENT_ORIGINS ||
  result.data.CLIENT_URL ||
  (result.data.NODE_ENV === "production" ? "" : "http://localhost:5173");

if (!rawOrigins) {
  throw new Error("CLIENT_ORIGINS is required in production");
}

if (
  result.data.NODE_ENV === "production" &&
  result.data.PRIVATE_STORAGE_DRIVER !== "s3"
) {
  throw new Error(
    "PRIVATE_STORAGE_DRIVER must be s3 in production so uploaded files are durable",
  );
}

if (
  result.data.PRIVATE_STORAGE_DRIVER === "s3" &&
  (!result.data.S3_BUCKET || !result.data.S3_REGION)
) {
  throw new Error(
    "S3_BUCKET and S3_REGION are required when PRIVATE_STORAGE_DRIVER is s3",
  );
}

const environment = Object.freeze({
  ...result.data,
  allowedOrigins: Object.freeze(parseAllowedOrigins(rawOrigins)),
  isProduction: result.data.NODE_ENV === "production",
  isTest: result.data.NODE_ENV === "test",
});

export default environment;
