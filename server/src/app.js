import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prisma from "./lib/prisma.js";
import environment from "./config/environment.js";
import authRouter from "./routes/auth.routes.js";
import ngoProfileRouter from "./routes/ngo-profile.routes.js";
import ngoDocumentRouter from "./routes/ngo-document.routes.js";
import adminNgoRouter from "./routes/admin-ngo.routes.js";
import notificationRouter from "./routes/notification.routes.js";
import ngoRequirementRouter from "./routes/ngo-requirement.routes.js";
import publicRequirementRouter from "./routes/public-requirement.routes.js";
import publicNgoRouter from "./routes/public-ngo.routes.js";
import donorOfferRouter from "./routes/donor-offer.routes.js";
import ngoOfferRouter from "./routes/ngo-offer.routes.js";
import {
  impactReportRouter,
  offerImpactRouter,
} from "./routes/ngo-impact-report.routes.js";
import donorImpactReportRouter from "./routes/donor-impact-report.routes.js";
import impactEvidenceRouter from "./routes/impact-evidence.routes.js";
import adminOperationsRouter from "./routes/admin-operations.routes.js";
import AppError from "./utils/app-error.js";
import {
  apiRateLimiter,
  corsOptions,
  preventPrivateResponseCaching,
  validateRequestOrigin,
} from "./middleware/security.js";

const app = express();
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const clientDistRoot = path.resolve(currentDirectory, "../../client/dist");

app.disable("x-powered-by");

if (environment.TRUST_PROXY_HOPS > 0) {
  app.set("trust proxy", environment.TRUST_PROXY_HOPS);
}

app.use(
  helmet({
    strictTransportSecurity: environment.isProduction ? undefined : false,
  }),
);
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));
app.use("/api", apiRateLimiter, validateRequestOrigin);
app.use(
  [
    "/api/auth",
    "/api/ngo",
    "/api/admin",
    "/api/donor",
    "/api/notifications",
    "/api/impact-evidence",
  ],
  preventPrivateResponseCaching,
);

app.get("/health", (request, response) => {
  response.json({
    status: "success",
    message: "Daanova API is healthy",
  });
});

app.get("/health/database", async (_request, response, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    response.json({
      status: "success",
      message: "Daanova database is healthy",
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRouter);
app.use("/api/ngo/profile", ngoProfileRouter);
app.use("/api/ngo/documents", ngoDocumentRouter);
app.use("/api/admin/ngos", adminNgoRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/ngo/requirements", ngoRequirementRouter);
app.use("/api/requirements", publicRequirementRouter);
app.use("/api/ngos", publicNgoRouter);
app.use("/api/donor/offers", donorOfferRouter);
app.use("/api/ngo/offers", ngoOfferRouter);
app.use("/api/ngo/offers", offerImpactRouter);
app.use("/api/ngo/impact-reports", impactReportRouter);
app.use("/api/donor/offers", donorImpactReportRouter);
app.use("/api/impact-evidence", impactEvidenceRouter);
app.use("/api/admin", adminOperationsRouter);

app.use("/api", (_request, response) => {
  response.status(404).json({
    status: "error",
    message: "API route not found",
  });
});

if (environment.isProduction) {
  app.use(
    express.static(clientDistRoot, {
      index: false,
      maxAge: "1y",
      immutable: true,
    }),
  );

  app.get(/^(?!\/health(?:\/|$)).*/, (_request, response, next) => {
    response.setHeader("Cache-Control", "no-cache");
    response.sendFile(path.join(clientDistRoot, "index.html"), (error) => {
      if (error) {
        next(error);
      }
    });
  });
}

app.use((_request, response) => {
  response.status(404).json({
    status: "error",
    message: "API route not found",
  });
});

app.use((error, request, response, _next) => {
  const isUploadError = error instanceof multer.MulterError;
  const isRequestTooLarge = error.type === "entity.too.large";
  const isInvalidJson = error.type === "entity.parse.failed";
  const statusCode =
    error instanceof AppError || isUploadError
      ? error.statusCode || 400
      : isRequestTooLarge
        ? 413
        : isInvalidJson
          ? 400
          : 500;

  const message =
    error instanceof AppError
      ? error.message
      : isRequestTooLarge
        ? "Request body is too large"
        : isInvalidJson
          ? "Request body contains invalid JSON"
          : isUploadError && error.code === "LIMIT_FILE_SIZE"
            ? "Document must not exceed 5 MB"
            : isUploadError
              ? "Document upload failed"
              : "Internal server error";

  if (
    !(error instanceof AppError) &&
    !isUploadError &&
    !isRequestTooLarge &&
    !isInvalidJson
  ) {
    console.error(error);
  }

  response.status(statusCode).json({
    status: "error",
    message,
  });
});

export default app;
