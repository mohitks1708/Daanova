import { z } from "zod";

const notificationListQuerySchema = z.object({
  unreadOnly: z
    .enum(["true", "false"], {
      error: "Unread-only filter must be true or false",
    })
    .default("false")
    .transform((value) => value === "true"),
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

const notificationIdParamsSchema = z.object({
  notificationId: z.uuid("Notification ID must be a valid UUID"),
});

export { notificationIdParamsSchema, notificationListQuerySchema };
