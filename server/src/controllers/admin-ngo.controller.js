import {
  approveNgoDocument,
  approveNgoVerification,
  getAdminNgoDocumentFile,
  getAdminNgoDetails,
  listAdminNgos,
  rejectNgoDocument,
  rejectNgoVerification,
  restoreNgoVerification,
  suspendNgoVerification,
} from "../services/admin-ngo.service.js";

async function listAdminNgosController(request, response, next) {
  try {
    const result = await listAdminNgos(request.validated.query);

    response.json({
      status: "success",
      message: "NGOs retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getAdminNgoDetailsController(request, response, next) {
  try {
    const ngo = await getAdminNgoDetails(request.validated.params.ngoId);

    response.json({
      status: "success",
      message: "NGO details retrieved successfully",
      data: {
        ngo,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getAdminNgoDocumentFileController(request, response, next) {
  try {
    const { ngoId, documentId } = request.validated.params;
    const document = await getAdminNgoDocumentFile(ngoId, documentId);
    const safeFileName = document.originalFileName.replace(/["\r\n]/g, "_");

    response.type(document.mimeType);
    response.setHeader(
      "Content-Disposition",
      `inline; filename="${safeFileName}"`,
    );

    response.send(document.fileBuffer);
  } catch (error) {
    next(error);
  }
}

async function approveNgoDocumentController(request, response, next) {
  try {
    const { ngoId, documentId } = request.validated.params;
    const ngoDocument = await approveNgoDocument(
      request.user.id,
      ngoId,
      documentId,
    );

    response.json({
      status: "success",
      message: "NGO document approved successfully",
      data: {
        ngoDocument,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function rejectNgoDocumentController(request, response, next) {
  try {
    const { ngoId, documentId } = request.validated.params;
    const ngoDocument = await rejectNgoDocument(
      request.user.id,
      ngoId,
      documentId,
      request.body.remarks,
    );

    response.json({
      status: "success",
      message: "NGO document rejected successfully",
      data: {
        ngoDocument,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function approveNgoVerificationController(request, response, next) {
  try {
    const ngo = await approveNgoVerification(
      request.user.id,
      request.validated.params.ngoId,
    );

    response.json({
      status: "success",
      message: "NGO verification approved successfully",
      data: {
        ngo,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function rejectNgoVerificationController(request, response, next) {
  try {
    const ngo = await rejectNgoVerification(
      request.user.id,
      request.validated.params.ngoId,
      request.body.remarks,
    );

    response.json({
      status: "success",
      message: "NGO verification rejected successfully",
      data: {
        ngo,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function suspendNgoVerificationController(request, response, next) {
  try {
    const ngo = await suspendNgoVerification(
      request.user.id,
      request.validated.params.ngoId,
      request.body.remarks,
    );
    response.json({
      status: "success",
      message: "NGO verification suspended and active sessions revoked",
      data: { ngo },
    });
  } catch (error) {
    next(error);
  }
}

async function restoreNgoVerificationController(request, response, next) {
  try {
    const ngo = await restoreNgoVerification(
      request.user.id,
      request.validated.params.ngoId,
      request.body.remarks,
    );
    response.json({
      status: "success",
      message: "NGO verification restored successfully",
      data: { ngo },
    });
  } catch (error) {
    next(error);
  }
}

export {
  listAdminNgosController,
  getAdminNgoDetailsController,
  getAdminNgoDocumentFileController,
  approveNgoDocumentController,
  rejectNgoDocumentController,
  approveNgoVerificationController,
  rejectNgoVerificationController,
  restoreNgoVerificationController,
  suspendNgoVerificationController,
};
