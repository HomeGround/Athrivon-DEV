-- Coach availability, booked sessions (with database-enforced no-overlap rules) and rescheduling.

-- CreateEnum
CREATE TYPE "SessionKind" AS ENUM ('program_session', 'evaluation');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('booked', 'completed', 'no_show', 'cancelled_by_athlete', 'cancelled_by_coach', 'rescheduled');

-- CreateEnum
CREATE TYPE "SessionChangeStatus" AS ENUM ('pending', 'accepted', 'declined', 'expired');

-- CreateTable
CREATE TABLE "coach_availability_weeks" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "week_start" DATE NOT NULL,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_availability_weeks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_availability_windows" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_availability_windows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "kind" "SessionKind" NOT NULL DEFAULT 'program_session',
    "purchase_id" TEXT,
    "curriculum_enrollment_id" TEXT,
    "program_id" TEXT,
    "athlete_profile_id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "venue_profile_id" TEXT NOT NULL,
    "facility_id" TEXT NOT NULL,
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'booked',
    "completed_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "cancel_reason" TEXT,
    "rescheduled_from_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session_change_requests" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "reason" TEXT,
    "status" "SessionChangeStatus" NOT NULL DEFAULT 'pending',
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "resulting_session_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "session_change_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session_change_options" (
    "id" TEXT NOT NULL,
    "change_request_id" TEXT NOT NULL,
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "session_change_options_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "coach_availability_weeks_program_id_idx" ON "coach_availability_weeks"("program_id");

-- CreateIndex
CREATE UNIQUE INDEX "coach_availability_weeks_coach_profile_id_program_id_week_s_key" ON "coach_availability_weeks"("coach_profile_id", "program_id", "week_start");

-- CreateIndex
CREATE INDEX "coach_availability_windows_coach_profile_id_program_id_star_idx" ON "coach_availability_windows"("coach_profile_id", "program_id", "start_at");

-- CreateIndex
CREATE INDEX "coach_availability_windows_program_id_start_at_idx" ON "coach_availability_windows"("program_id", "start_at");

-- CreateIndex
CREATE INDEX "sessions_athlete_profile_id_start_at_idx" ON "sessions"("athlete_profile_id", "start_at");

-- CreateIndex
CREATE INDEX "sessions_coach_profile_id_start_at_idx" ON "sessions"("coach_profile_id", "start_at");

-- CreateIndex
CREATE INDEX "sessions_purchase_id_idx" ON "sessions"("purchase_id");

-- CreateIndex
CREATE INDEX "sessions_curriculum_enrollment_id_idx" ON "sessions"("curriculum_enrollment_id");

-- CreateIndex
CREATE INDEX "sessions_status_start_at_idx" ON "sessions"("status", "start_at");

-- CreateIndex
CREATE INDEX "session_change_requests_session_id_idx" ON "session_change_requests"("session_id");

-- CreateIndex
CREATE INDEX "session_change_requests_status_expires_at_idx" ON "session_change_requests"("status", "expires_at");

-- CreateIndex
CREATE INDEX "session_change_options_change_request_id_idx" ON "session_change_options"("change_request_id");

-- AddForeignKey
ALTER TABLE "coach_availability_weeks" ADD CONSTRAINT "coach_availability_weeks_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_availability_weeks" ADD CONSTRAINT "coach_availability_weeks_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_availability_windows" ADD CONSTRAINT "coach_availability_windows_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_availability_windows" ADD CONSTRAINT "coach_availability_windows_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_purchase_id_fkey" FOREIGN KEY ("purchase_id") REFERENCES "program_purchases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_curriculum_enrollment_id_fkey" FOREIGN KEY ("curriculum_enrollment_id") REFERENCES "curriculum_enrollments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_athlete_profile_id_fkey" FOREIGN KEY ("athlete_profile_id") REFERENCES "athlete_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_venue_profile_id_fkey" FOREIGN KEY ("venue_profile_id") REFERENCES "venue_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "venue_sport_facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_rescheduled_from_id_fkey" FOREIGN KEY ("rescheduled_from_id") REFERENCES "sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_change_requests" ADD CONSTRAINT "session_change_requests_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_change_requests" ADD CONSTRAINT "session_change_requests_resulting_session_id_fkey" FOREIGN KEY ("resulting_session_id") REFERENCES "sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_change_options" ADD CONSTRAINT "session_change_options_change_request_id_fkey" FOREIGN KEY ("change_request_id") REFERENCES "session_change_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma cannot express. Prisma does not describe CHECK or EXCLUDE
-- constraints, so they live here and are verified by the migration tests.

-- Lets a plain "=" on text columns take part in a gist exclusion constraint.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- A published week always starts on a Monday.
ALTER TABLE "coach_availability_weeks" ADD CONSTRAINT "coach_availability_weeks_monday_check"
  CHECK (EXTRACT(ISODOW FROM "week_start") = 1);

ALTER TABLE "coach_availability_windows" ADD CONSTRAINT "coach_availability_windows_time_order_check"
  CHECK ("end_at" > "start_at");

-- Windows of the same coach AND program may not overlap each other. (Windows
-- of different programs may: that clash is resolved when someone books.)
ALTER TABLE "coach_availability_windows" ADD CONSTRAINT "coach_availability_windows_no_overlap"
  EXCLUDE USING gist (
    "coach_profile_id" WITH =,
    "program_id" WITH =,
    tstzrange("start_at", "end_at") WITH &&
  );

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_time_order_check"
  CHECK ("end_at" > "start_at");

-- A program session must belong to a purchase and one of its stages;
-- evaluations are the only sessions allowed to have neither.
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_program_session_needs_purchase_check"
  CHECK (
    "kind" <> 'program_session'
    OR ("purchase_id" IS NOT NULL AND "curriculum_enrollment_id" IS NOT NULL)
  );

-- The core booking guarantee: two ACTIVE sessions can never overlap for the
-- same coach, the same facility or the same athlete, so two people tapping
-- at the same moment cannot both win. Cancelled and rescheduled sessions
-- do not count, so their time is free again immediately.
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_coach_no_overlap"
  EXCLUDE USING gist ("coach_profile_id" WITH =, tstzrange("start_at", "end_at") WITH &&)
  WHERE ("status" IN ('booked', 'completed', 'no_show'));

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_facility_no_overlap"
  EXCLUDE USING gist ("facility_id" WITH =, tstzrange("start_at", "end_at") WITH &&)
  WHERE ("status" IN ('booked', 'completed', 'no_show'));

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_athlete_no_overlap"
  EXCLUDE USING gist ("athlete_profile_id" WITH =, tstzrange("start_at", "end_at") WITH &&)
  WHERE ("status" IN ('booked', 'completed', 'no_show'));

ALTER TABLE "session_change_options" ADD CONSTRAINT "session_change_options_time_order_check"
  CHECK ("end_at" > "start_at");
