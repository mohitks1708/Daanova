import { z } from "zod";
import prisma from "../src/lib/prisma.js";
import { UserRole } from "../src/generated/prisma/enums.ts";
import { hashPassword } from "../src/utils/password.js";

const adminEnvironmentSchema = z.object({
  ADMIN_NAME: z
    .string()
    .trim()
    .min(2, "ADMIN_NAME must contain at least 2 characters")
    .max(100, "ADMIN_NAME must not exceed 100 characters"),
  ADMIN_EMAIL: z
    .string()
    .trim()
    .toLowerCase()
    .email("ADMIN_EMAIL must be a valid email address"),
  ADMIN_PHONE: z
    .string()
    .trim()
    .min(7, "ADMIN_PHONE is too short")
    .max(20, "ADMIN_PHONE is too long")
    .regex(/^\+?[0-9\s-]+$/, "ADMIN_PHONE must be a valid phone number"),
  ADMIN_PASSWORD: z
    .string()
    .min(8, "ADMIN_PASSWORD must contain at least 8 characters")
    .max(72, "ADMIN_PASSWORD must not exceed 72 characters")
    .regex(/[a-z]/, "ADMIN_PASSWORD must contain a lowercase letter")
    .regex(/[A-Z]/, "ADMIN_PASSWORD must contain an uppercase letter")
    .regex(/[0-9]/, "ADMIN_PASSWORD must contain a number"),
});

async function createAdmin() {
  const result = adminEnvironmentSchema.safeParse(process.env);

  if (!result.success) {
    const messages = result.error.issues.map((issue) => issue.message);
    throw new Error(`Admin configuration is invalid:\n- ${messages.join("\n- ")}`);
  }

  const {
    ADMIN_NAME: name,
    ADMIN_EMAIL: email,
    ADMIN_PHONE: phone,
    ADMIN_PASSWORD: password,
  } = result.data;

  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
    select: {
      role: true,
    },
  });

  if (existingUser) {
    if (existingUser.role !== UserRole.ADMIN) {
      throw new Error(
        "This email already belongs to a non-admin account. Its role was not changed.",
      );
    }

    console.log("Admin account already exists. No changes were made.");
    return;
  }

  const passwordHash = await hashPassword(password);

  const admin = await prisma.user.create({
    data: {
      name,
      email,
      phone,
      passwordHash,
      role: UserRole.ADMIN,
      emailVerified: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      accountStatus: true,
      createdAt: true,
    },
  });

  console.log("Admin account created successfully:", admin);
}

createAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
