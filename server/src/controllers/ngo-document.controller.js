import AppError from "../utils/app-error.js";
import {
  listNgoDocuments,
  uploadNgoDocument,
} from "../services/ngo-document.service.js";

async function uploadNgoDocumentController(request, response, next) {
  try {
    if (!request.file) {
      throw new AppError("Select a document to upload", 400);
    }

    const ngoDocument = await uploadNgoDocument(
      request.user.id,
      request.body.documentType,
      request.file,
    );

    response.status(201).json({
      status: "success",
      message: "NGO document uploaded successfully",
      data: {
        ngoDocument,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function listNgoDocumentsController(request, response, next) {
  try {
    const ngoDocuments = await listNgoDocuments(request.user.id);

    response.json({
      status: "success",
      message: "NGO documents retrieved successfully",
      data: {
        ngoDocuments,
      },
    });
  } catch (error) {
    next(error);
  }
}

export { uploadNgoDocumentController, listNgoDocumentsController };
