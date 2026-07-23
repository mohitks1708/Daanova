import { rateLimit } from "express-rate-limit";
import environment from "../config/environment.js";
import AppError from "../utils/app-error.js";

const allowedOriginSet = new Set(environment.allowedOrigins);
const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

const corsOptions = {
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOriginSet.has(origin)) {
      callback(null, true);
      return;
    }

    callback(new AppError("Origin is not allowed", 403));
  },
};

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: environment.isTest ? 10_000 : 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    status: "error",
    message: "Too many requests. Please try again later.",
  },
});

function validateRequestOrigin(request, _response, next) {
  if (safeMethods.has(request.method)) {
    next();
    return;
  }

  const origin = request.get("origin");

  if (origin && !allowedOriginSet.has(origin)) {
    next(new AppError("Origin is not allowed", 403));
    return;
  }

  next();
}

function preventPrivateResponseCaching(_request, response, next) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Pragma", "no-cache");
  next();
}

export {
  apiRateLimiter,
  corsOptions,
  preventPrivateResponseCaching,
  validateRequestOrigin,
};
