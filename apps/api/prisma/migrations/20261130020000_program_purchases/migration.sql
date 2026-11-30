-- Purchases, payments, per-stage progress and extension requests.

-- CreateEnum
CREATE TYPE "ProgramPurchaseStatus" AS ENUM ('pending_payment', 'active', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "CurriculumEnrollmentStatus" AS ENUM ('locked', 'in_progress', 'awaiting_decision', 'completed');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('pending', 'succeeded', 'failed');

-- CreateEnum
CREATE TYPE "ExtensionRequestStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateTable
CREATE TABLE "program_purchases" (
    "id" TEXT NOT NULL,
    "athlete_profile_id" TEXT NOT NULL,
    "purchased_by_user_id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "status" "ProgramPurchaseStatus" NOT NULL DEFAULT 'pending_payment',
    "price_minor" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "total_weeks" INTEGER NOT NULL,
    "total_sessions" INTEGER NOT NULL,
    "current_curriculum_id" TEXT,
    "activated_at" TIMESTAMPTZ(3),
    "completed_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "program_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "purchase_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_order_id" TEXT NOT NULL,
    "provider_payment_id" TEXT,
    "amount_minor" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" "PaymentStatus" NOT NULL DEFAULT 'pending',
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "curriculum_enrollments" (
    "id" TEXT NOT NULL,
    "purchase_id" TEXT NOT NULL,
    "curriculum_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "sessions_total" INTEGER NOT NULL,
    "sessions_per_week" INTEGER NOT NULL,
    "session_minutes" INTEGER NOT NULL,
    "sessions_completed" INTEGER NOT NULL DEFAULT 0,
    "status" "CurriculumEnrollmentStatus" NOT NULL DEFAULT 'locked',
    "decided_by_coach_id" TEXT,
    "decided_at" TIMESTAMPTZ(3),
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "curriculum_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "extension_requests" (
    "id" TEXT NOT NULL,
    "curriculum_enrollment_id" TEXT NOT NULL,
    "requested_by_coach_id" TEXT NOT NULL,
    "extra_sessions_requested" INTEGER NOT NULL,
    "reason" TEXT,
    "status" "ExtensionRequestStatus" NOT NULL DEFAULT 'pending',
    "extra_sessions_approved" INTEGER,
    "decided_by_user_id" TEXT,
    "decided_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "extension_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "program_purchases_athlete_profile_id_idx" ON "program_purchases"("athlete_profile_id");

-- CreateIndex
CREATE INDEX "program_purchases_coach_profile_id_status_idx" ON "program_purchases"("coach_profile_id", "status");

-- CreateIndex
CREATE INDEX "program_purchases_program_id_idx" ON "program_purchases"("program_id");

-- CreateIndex
CREATE INDEX "payments_purchase_id_idx" ON "payments"("purchase_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_provider_provider_order_id_key" ON "payments"("provider", "provider_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_provider_provider_payment_id_key" ON "payments"("provider", "provider_payment_id");

-- CreateIndex
CREATE INDEX "curriculum_enrollments_curriculum_id_idx" ON "curriculum_enrollments"("curriculum_id");

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_enrollments_purchase_id_curriculum_id_key" ON "curriculum_enrollments"("purchase_id", "curriculum_id");

-- CreateIndex
CREATE UNIQUE INDEX "curriculum_enrollments_purchase_id_position_key" ON "curriculum_enrollments"("purchase_id", "position");

-- CreateIndex
CREATE INDEX "extension_requests_curriculum_enrollment_id_idx" ON "extension_requests"("curriculum_enrollment_id");

-- CreateIndex
CREATE INDEX "extension_requests_status_created_at_idx" ON "extension_requests"("status", "created_at");

-- AddForeignKey
ALTER TABLE "program_purchases" ADD CONSTRAINT "program_purchases_athlete_profile_id_fkey" FOREIGN KEY ("athlete_profile_id") REFERENCES "athlete_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_purchases" ADD CONSTRAINT "program_purchases_purchased_by_user_id_fkey" FOREIGN KEY ("purchased_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_purchases" ADD CONSTRAINT "program_purchases_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_purchases" ADD CONSTRAINT "program_purchases_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_purchases" ADD CONSTRAINT "program_purchases_current_curriculum_id_fkey" FOREIGN KEY ("current_curriculum_id") REFERENCES "curricula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_purchase_id_fkey" FOREIGN KEY ("purchase_id") REFERENCES "program_purchases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "curriculum_enrollments" ADD CONSTRAINT "curriculum_enrollments_purchase_id_fkey" FOREIGN KEY ("purchase_id") REFERENCES "program_purchases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "curriculum_enrollments" ADD CONSTRAINT "curriculum_enrollments_curriculum_id_fkey" FOREIGN KEY ("curriculum_id") REFERENCES "curricula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "curriculum_enrollments" ADD CONSTRAINT "curriculum_enrollments_decided_by_coach_id_fkey" FOREIGN KEY ("decided_by_coach_id") REFERENCES "coach_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "extension_requests" ADD CONSTRAINT "extension_requests_curriculum_enrollment_id_fkey" FOREIGN KEY ("curriculum_enrollment_id") REFERENCES "curriculum_enrollments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "extension_requests" ADD CONSTRAINT "extension_requests_requested_by_coach_id_fkey" FOREIGN KEY ("requested_by_coach_id") REFERENCES "coach_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "extension_requests" ADD CONSTRAINT "extension_requests_decided_by_user_id_fkey" FOREIGN KEY ("decided_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rules Prisma cannot express.

-- An athlete can have only one open (pending or active) purchase of a program.
CREATE UNIQUE INDEX "program_purchases_one_open_per_athlete_program"
  ON "program_purchases" ("athlete_profile_id", "program_id")
  WHERE "status" IN ('pending_payment', 'active');

ALTER TABLE "program_purchases" ADD CONSTRAINT "program_purchases_amounts_check"
  CHECK ("price_minor" >= 0 AND "total_weeks" >= 0 AND "total_sessions" >= 0);

ALTER TABLE "payments" ADD CONSTRAINT "payments_amount_minor_check"
  CHECK ("amount_minor" >= 0);

ALTER TABLE "curriculum_enrollments" ADD CONSTRAINT "curriculum_enrollments_numbers_check"
  CHECK (
    "position" >= 1
    AND "sessions_total" > 0
    AND "sessions_per_week" > 0
    AND "session_minutes" > 0
    AND "sessions_completed" >= 0
    AND "sessions_completed" <= "sessions_total"
  );

ALTER TABLE "extension_requests" ADD CONSTRAINT "extension_requests_numbers_check"
  CHECK (
    "extra_sessions_requested" > 0
    AND ("extra_sessions_approved" IS NULL OR "extra_sessions_approved" >= 0)
  );
