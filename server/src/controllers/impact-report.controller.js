import AppError from "../utils/app-error.js";
import {
  createImpactReport,
  deleteImpactEvidence,
  getDonorImpactReport,
  getImpactEvidenceFile,
  getNgoImpactReport,
  publishImpactReport,
  updateImpactReport,
  uploadImpactEvidence,
} from "../services/impact-report.service.js";

async function createImpactReportController(request, response, next) {
  try {
    const report = await createImpactReport(
      request.user.id,
      request.validated.params.offerId,
      request.body,
    );

    response.status(201).json({
      status: "success",
      message: "Impact report draft created successfully",
      data: { report },
    });
  } catch (error) {
    next(error);
  }
}

async function getNgoImpactReportController(request, response, next) {
  try {
    const report = await getNgoImpactReport(
      request.user.id,
      request.validated.params.offerId,
    );

    response.json({
      status: "success",
      message: "Impact report retrieved successfully",
      data: { report },
    });
  } catch (error) {
    next(error);
  }
}

async function updateImpactReportController(request, response, next) {
  try {
    const report = await updateImpactReport(
      request.user.id,
      request.validated.params.reportId,
      request.body,
    );

    response.json({
      status: "success",
      message: "Impact report draft updated successfully",
      data: { report },
    });
  } catch (error) {
    next(error);
  }
}

async function uploadImpactEvidenceController(request, response, next) {
  try {
    if (!request.file) {
      throw new AppError("Select an evidence file to upload", 400);
    }

    const evidence = await uploadImpactEvidence(
      request.user.id,
      request.validated.params.reportId,
      request.body.evidenceType,
      request.file,
    );

    response.status(201).json({
      status: "success",
      message: "Impact evidence uploaded successfully",
      data: { evidence },
    });
  } catch (error) {
    next(error);
  }
}

async function deleteImpactEvidenceController(request, response, next) {
  try {
    await deleteImpactEvidence(
      request.user.id,
      request.validated.params.reportId,
      request.validated.params.evidenceId,
    );

    response.json({
      status: "success",
      message: "Impact evidence deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}

async function publishImpactReportController(request, response, next) {
  try {
    const report = await publishImpactReport(
      request.user.id,
      request.validated.params.reportId,
    );

    response.json({
      status: "success",
      message: "Impact report published and Donor notified successfully",
      data: { report },
    });
  } catch (error) {
    next(error);
  }
}

async function getDonorImpactReportController(request, response, next) {
  try {
    const report = await getDonorImpactReport(
      request.user.id,
      request.validated.params.offerId,
    );

    response.json({
      status: "success",
      message: "Impact report retrieved successfully",
      data: { report },
    });
  } catch (error) {
    next(error);
  }
}

async function getImpactEvidenceFileController(request, response, next) {
  try {
    const evidence = await getImpactEvidenceFile(
      request.user,
      request.validated.params.evidenceId,
    );
    const safeFileName = evidence.originalFileName.replace(/["\r\n]/g, "_");

    response.type(evidence.mimeType);
    response.setHeader(
      "Content-Disposition",
      `inline; filename="${safeFileName}"`,
    );

    response.send(evidence.fileBuffer);
  } catch (error) {
    next(error);
  }
}

export {
  createImpactReportController,
  deleteImpactEvidenceController,
  getDonorImpactReportController,
  getImpactEvidenceFileController,
  getNgoImpactReportController,
  publishImpactReportController,
  updateImpactReportController,
  uploadImpactEvidenceController,
};
