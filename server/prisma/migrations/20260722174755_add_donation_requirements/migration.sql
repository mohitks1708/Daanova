-- CreateEnum
CREATE TYPE "RequirementCategory" AS ENUM ('CLOTHES', 'BOOKS', 'FOOD', 'MEDICINES', 'STATIONERY', 'EDUCATIONAL_MATERIAL', 'OTHER');

-- CreateEnum
CREATE TYPE "RequirementUrgency" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'EMERGENCY');

-- CreateEnum
CREATE TYPE "RequirementStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'FULFILLED', 'CLOSED');

-- CreateTable
CREATE TABLE "donation_requirements" (
    "id" UUID NOT NULL,
    "ngo_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "category" "RequirementCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "quantity_needed" INTEGER NOT NULL,
    "quantity_fulfilled" INTEGER NOT NULL DEFAULT 0,
    "unit" TEXT NOT NULL,
    "urgency" "RequirementUrgency" NOT NULL DEFAULT 'MEDIUM',
    "deadline" TIMESTAMP(3),
    "delivery_address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "status" "RequirementStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donation_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "donation_requirements_ngo_id_status_idx" ON "donation_requirements"("ngo_id", "status");

-- CreateIndex
CREATE INDEX "donation_requirements_category_status_idx" ON "donation_requirements"("category", "status");

-- CreateIndex
CREATE INDEX "donation_requirements_city_state_idx" ON "donation_requirements"("city", "state");

-- CreateIndex
CREATE INDEX "donation_requirements_deadline_idx" ON "donation_requirements"("deadline");

-- AddForeignKey
ALTER TABLE "donation_requirements" ADD CONSTRAINT "donation_requirements_ngo_id_fkey" FOREIGN KEY ("ngo_id") REFERENCES "ngo_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
