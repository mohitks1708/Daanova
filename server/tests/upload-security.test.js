import { describe, expect, it, vi } from "vitest";
import {
  hasExpectedFileSignature,
  validateFileSignature,
} from "../src/middleware/validate-file-signature.js";

function createFile(mimetype, bytes) {
  return {
    mimetype,
    buffer: Buffer.from(bytes),
  };
}

describe("upload file-signature security", () => {
  it.each([
    ["PDF", "application/pdf", Buffer.from("%PDF-1.7\n")],
    ["JPEG", "image/jpeg", [0xff, 0xd8, 0xff, 0xe0]],
    ["PNG", "image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ])("accepts a real %s signature", (_label, mimetype, bytes) => {
    expect(hasExpectedFileSignature(createFile(mimetype, bytes))).toBe(true);
  });

  it("rejects text disguised with an allowed MIME type", () => {
    expect(
      hasExpectedFileSignature(
        createFile("application/pdf", "This is not really a PDF"),
      ),
    ).toBe(false);
  });

  it("rejects a valid signature paired with the wrong MIME type", () => {
    expect(
      hasExpectedFileSignature(
        createFile("image/png", Buffer.from("%PDF-1.7\n")),
      ),
    ).toBe(false);
  });

  it("passes requests without a file to the existing required-file checks", () => {
    const next = vi.fn();

    validateFileSignature({}, {}, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("returns a safe validation error when the signature is invalid", () => {
    const next = vi.fn();
    const request = {
      file: createFile("image/jpeg", "not a jpeg"),
    };

    validateFileSignature(request, {}, next);

    const [error] = next.mock.calls[0];
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(
      "File contents do not match an allowed PDF, JPEG, or PNG format",
    );
  });
});
