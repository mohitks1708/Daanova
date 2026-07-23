import { MINUTE, rateLimit } from "express-rate-limit";

const loginRateLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    status: "error",
    message: "Too many failed login attempts. Please try again after 15 minutes.",
  },
});

export { loginRateLimiter };
