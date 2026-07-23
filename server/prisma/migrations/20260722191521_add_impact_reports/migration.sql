-- CreateEnum
CREATE TYPE "ImpactReportStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "ImpactEvidenceType" AS ENUM ('PHOTO', 'BILL', 'RECEIPT', 'REPORT', 'OTHER');

-- CreateTable
CREATE TABLE "donation_impact_reports" (
    "id" UUID NOT NULL,
    "offer_id" UUID NOT NULL,
    "ngo_id" UUID NOT NULL,
    "usage_title" TEXT NOT NULL,
    "usage_summary" TEXT NOT NULL,
    "usage_location" TEXT NOT NULL,
    "beneficiary_details" TEXT,
    "beneficiaries_count" INTEGER,
    "used_at" TIMESTAMP(3) NOT NULL,
    "status" "ImpactReportStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donation_impact_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "impact_evidence" (
    "id" UUID NOT NULL,
    "impact_report_id" UUID NOT NULL,
    "evidence_type" "ImpactEvidenceType" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "original_file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "impact_evidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "donation_impact_reports_offer_id_key" ON "donation_impact_reports"("offer_id");

-- CreateIndex
CREATE INDEX "donation_impact_reports_ngo_id_status_idx" ON "donation_impact_reports"("ngo_id", "status");

-- CreateIndex
CREATE INDEX "donation_impact_reports_status_published_at_idx" ON "donation_impact_reports"("status", "published_at");

-- CreateIndex
CREATE INDEX "impact_evidence_impact_report_id_idx" ON "impact_evidence"("impact_report_id");

-- AddForeignKey
ALTER TABLE "donation_impact_reports" ADD CONSTRAINT "donation_impact_reports_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "donation_offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation_impact_reports" ADD CONSTRAINT "donation_impact_reports_ngo_id_fkey" FOREIGN KEY ("ngo_id") REFERENCES "ngo_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "impact_evidence" ADD CONSTRAINT "impact_evidence_impact_report_id_fkey" FOREIGN KEY ("impact_report_id") REFERENCES "donation_impact_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
