import { MINUTE, rateLimit } from "express-rate-limit";

const uploadRateLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    status: "error",
    message: "Too many upload attempts. Please try again after 15 minutes.",
  },
});

export { uploadRateLimiter };
