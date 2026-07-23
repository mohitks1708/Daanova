-- CreateEnum
CREATE TYPE "DonationOfferStatus" AS ENUM ('REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'RECEIVED', 'COMPLETED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DonationDeliveryMethod" AS ENUM ('DONOR_DROP_OFF', 'NGO_PICKUP', 'COURIER');

-- CreateEnum
CREATE TYPE "DonationItemCondition" AS ENUM ('NEW', 'LIKE_NEW', 'GOOD', 'USABLE');

-- CreateTable
CREATE TABLE "donation_offers" (
    "id" UUID NOT NULL,
    "requirement_id" UUID NOT NULL,
    "donor_id" UUID NOT NULL,
    "quantity_offered" INTEGER NOT NULL,
    "item_condition" "DonationItemCondition" NOT NULL,
    "item_description" TEXT NOT NULL,
    "donor_message" TEXT,
    "delivery_method" "DonationDeliveryMethod" NOT NULL,
    "pickup_address" TEXT,
    "status" "DonationOfferStatus" NOT NULL DEFAULT 'REQUESTED',
    "ngo_response_remarks" TEXT,
    "accepted_at" TIMESTAMP(3),
    "in_progress_at" TIMESTAMP(3),
    "received_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "rejected_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donation_offers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "donation_offers_requirement_id_status_idx" ON "donation_offers"("requirement_id", "status");

-- CreateIndex
CREATE INDEX "donation_offers_donor_id_status_idx" ON "donation_offers"("donor_id", "status");

-- CreateIndex
CREATE INDEX "donation_offers_status_created_at_idx" ON "donation_offers"("status", "created_at");

-- AddForeignKey
ALTER TABLE "donation_offers" ADD CONSTRAINT "donation_offers_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "donation_requirements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation_offers" ADD CONSTRAINT "donation_offers_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
