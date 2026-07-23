-- CreateEnum
CREATE TYPE "NgoDocumentType" AS ENUM ('REGISTRATION_CERTIFICATE', 'TAX_EXEMPTION_CERTIFICATE', 'IDENTITY_PROOF', 'ADDRESS_PROOF', 'ANNUAL_REPORT', 'OTHER');

-- CreateEnum
CREATE TYPE "NgoDocumentReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "ngo_documents" (
    "id" UUID NOT NULL,
    "ngo_id" UUID NOT NULL,
    "document_type" "NgoDocumentType" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "original_file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "review_status" "NgoDocumentReviewStatus" NOT NULL DEFAULT 'PENDING',
    "review_remarks" TEXT,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMP(3),
    "reviewed_by_id" UUID,

    CONSTRAINT "ngo_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ngo_documents_ngo_id_idx" ON "ngo_documents"("ngo_id");

-- CreateIndex
CREATE INDEX "ngo_documents_review_status_idx" ON "ngo_documents"("review_status");

-- AddForeignKey
ALTER TABLE "ngo_documents" ADD CONSTRAINT "ngo_documents_ngo_id_fkey" FOREIGN KEY ("ngo_id") REFERENCES "ngo_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ngo_documents" ADD CONSTRAINT "ngo_documents_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
