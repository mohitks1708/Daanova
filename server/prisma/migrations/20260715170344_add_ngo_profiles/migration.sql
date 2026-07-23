-- CreateEnum
CREATE TYPE "NgoCategory" AS ENUM ('EDUCATION', 'HEALTHCARE', 'ANIMAL_WELFARE', 'DISASTER_RELIEF', 'COMMUNITY_DEVELOPMENT', 'ENVIRONMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "NgoVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateTable
CREATE TABLE "ngo_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "organization_name" TEXT NOT NULL,
    "registration_number" TEXT NOT NULL,
    "year_established" INTEGER,
    "category" "NgoCategory" NOT NULL,
    "description" TEXT,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "website_url" TEXT,
    "logo_url" TEXT,
    "verification_status" "NgoVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verification_remarks" TEXT,
    "verified_at" TIMESTAMP(3),
    "verified_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ngo_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ngo_profiles_user_id_key" ON "ngo_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "ngo_profiles_registration_number_key" ON "ngo_profiles"("registration_number");

-- AddForeignKey
ALTER TABLE "ngo_profiles" ADD CONSTRAINT "ngo_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ngo_profiles" ADD CONSTRAINT "ngo_profiles_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
