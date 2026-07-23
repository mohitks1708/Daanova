-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('NGO_VERIFICATION_APPROVED', 'NGO_VERIFICATION_REJECTED', 'NGO_VERIFICATION_SUSPENDED', 'DONATION_STATUS_UPDATED', 'IMPACT_REPORT_PUBLISHED', 'SYSTEM');

-- CreateEnum
CREATE TYPE "AdminActionType" AS ENUM ('NGO_APPROVED', 'NGO_REJECTED', 'NGO_SUSPENDED', 'USER_SUSPENDED', 'USER_REACTIVATED', 'REQUIREMENT_CLOSED');

-- CreateEnum
CREATE TYPE "AdminTargetType" AS ENUM ('NGO', 'USER', 'REQUIREMENT', 'DONATION');

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "related_ngo_id" UUID,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMP(3),

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_action_logs" (
    "id" UUID NOT NULL,
    "admin_id" UUID NOT NULL,
    "action" "AdminActionType" NOT NULL,
    "target_type" "AdminTargetType" NOT NULL,
    "target_id" UUID NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_action_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notifications_user_id_is_read_idx" ON "notifications"("user_id", "is_read");

-- CreateIndex
CREATE INDEX "notifications_created_at_idx" ON "notifications"("created_at");

-- CreateIndex
CREATE INDEX "notifications_related_ngo_id_idx" ON "notifications"("related_ngo_id");

-- CreateIndex
CREATE INDEX "admin_action_logs_admin_id_created_at_idx" ON "admin_action_logs"("admin_id", "created_at");

-- CreateIndex
CREATE INDEX "admin_action_logs_target_type_target_id_idx" ON "admin_action_logs"("target_type", "target_id");

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_related_ngo_id_fkey" FOREIGN KEY ("related_ngo_id") REFERENCES "ngo_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_action_logs" ADD CONSTRAINT "admin_action_logs_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
