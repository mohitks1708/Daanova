import { z } from "zod";

const nameRule = z
  .string()
  .trim()
  .min(2, "Full name must contain at least 2 characters")
  .max(100, "Full name must not exceed 100 characters");

const locationRule = z
  .string()
  .trim()
  .min(2, "Location must contain at least 2 characters")
  .max(100, "Location must not exceed 100 characters");

const passwordRule = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(72, "Password must not exceed 72 characters")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[0-9]/, "Password must contain a number");

const emailRule = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address");

const phoneRule = z
  .string()
  .trim()
  .min(7, "Phone number is too short")
  .max(20, "Phone number is too long")
  .regex(/^\+?[0-9\s-]+$/, "Enter a valid phone number");

const donorRegistrationSchema = z
  .object({
    fullName: nameRule,
    email: emailRule,
    phone: phoneRule,
    city: locationRule,
    state: locationRule,
    password: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const ngoRegistrationSchema = z
  .object({
    authorizedPersonName: nameRule,
    email: emailRule,
    phone: phoneRule,
    password: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email: emailRule,
  password: z.string().min(1, "Password is required"),
});

export { donorRegistrationSchema, ngoRegistrationSchema, loginSchema };
