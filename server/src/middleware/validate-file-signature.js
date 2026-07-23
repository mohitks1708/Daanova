import AppError from "../utils/app-error.js";

const fileSignaturesByMimeType = new Map([
  ["application/pdf", [Buffer.from("%PDF-", "ascii")]],
  ["image/jpeg", [Buffer.from([0xff, 0xd8, 0xff])]],
  [
    "image/png",
    [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  ],
]);

function bufferStartsWith(buffer, signature) {
  return (
    buffer.length >= signature.length &&
    buffer.subarray(0, signature.length).equals(signature)
  );
}

function hasExpectedFileSignature(file) {
  const expectedSignatures = fileSignaturesByMimeType.get(file.mimetype);

  return (
    Buffer.isBuffer(file.buffer) &&
    expectedSignatures?.some((signature) =>
      bufferStartsWith(file.buffer, signature),
    ) === true
  );
}

function validateFileSignature(request, _response, next) {
  if (!request.file) {
    return next();
  }

  if (!hasExpectedFileSignature(request.file)) {
    return next(
      new AppError(
        "File contents do not match an allowed PDF, JPEG, or PNG format",
        400,
      ),
    );
  }

  next();
}

export { hasExpectedFileSignature, validateFileSignature };
