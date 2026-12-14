-- Coach-assistant delegation: an ACTIVE coach_assistant_assignments row lets
-- the assistant act as that coach (everything the coach can do). Adds the
-- assignment lifecycle, a per-row "who actually did it" column on every
-- coach-side action, and an append-only coach_action_log for the rest.
-- All additions are nullable or defaulted, so existing rows stay valid
-- (existing assignments become 'active').

warn The configuration property `package.json#prisma` is deprecated and will be removed in Prisma 7. Please migrate to a Prisma config file (e.g., `prisma.config.ts`).
For more information, see: https://pris.ly/prisma-config

-- CreateEnum
CREATE TYPE "AssistantAssignmentStatus" AS ENUM ('active', 'revoked');

-- AlterTable
ALTER TABLE "coach_assistant_assignments" ADD COLUMN     "assigned_by_user_id" TEXT,
ADD COLUMN     "revoked_at" TIMESTAMPTZ(3),
ADD COLUMN     "revoked_by_user_id" TEXT,
ADD COLUMN     "status" "AssistantAssignmentStatus" NOT NULL DEFAULT 'active';

-- AlterTable
ALTER TABLE "curriculum_enrollments" ADD COLUMN     "decided_by_user_id" TEXT;

-- AlterTable
ALTER TABLE "extension_requests" ADD COLUMN     "requested_by_user_id" TEXT;

-- AlterTable
ALTER TABLE "coach_availability_weeks" ADD COLUMN     "submitted_by_user_id" TEXT;

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "cancelled_by_user_id" TEXT,
ADD COLUMN     "completed_by_user_id" TEXT;

-- AlterTable
ALTER TABLE "session_change_requests" ADD COLUMN     "requested_by_user_id" TEXT;

-- AlterTable
ALTER TABLE "skill_results" ADD COLUMN     "recorded_by_user_id" TEXT;

-- CreateTable
CREATE TABLE "coach_action_log" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "via_assistant" BOOLEAN NOT NULL DEFAULT false,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "details" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_action_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "coach_action_log_coach_profile_id_created_at_idx" ON "coach_action_log"("coach_profile_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "coach_action_log_actor_user_id_created_at_idx" ON "coach_action_log"("actor_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "coach_assistant_assignments_coach_profile_id_status_idx" ON "coach_assistant_assignments"("coach_profile_id", "status");

-- AddForeignKey
ALTER TABLE "coach_assistant_assignments" ADD CONSTRAINT "coach_assistant_assignments_assigned_by_user_id_fkey" FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_assistant_assignments" ADD CONSTRAINT "coach_assistant_assignments_revoked_by_user_id_fkey" FOREIGN KEY ("revoked_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_action_log" ADD CONSTRAINT "coach_action_log_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_action_log" ADD CONSTRAINT "coach_action_log_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "curriculum_enrollments" ADD CONSTRAINT "curriculum_enrollments_decided_by_user_id_fkey" FOREIGN KEY ("decided_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "extension_requests" ADD CONSTRAINT "extension_requests_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_availability_weeks" ADD CONSTRAINT "coach_availability_weeks_submitted_by_user_id_fkey" FOREIGN KEY ("submitted_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_completed_by_user_id_fkey" FOREIGN KEY ("completed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_cancelled_by_user_id_fkey" FOREIGN KEY ("cancelled_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_change_requests" ADD CONSTRAINT "session_change_requests_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_results" ADD CONSTRAINT "skill_results_recorded_by_user_id_fkey" FOREIGN KEY ("recorded_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ---------------------------------------------------------------------
-- Rules Prisma cannot express (same convention as the 202611300x migrations)
-- ---------------------------------------------------------------------

-- A revoked assignment has a revoke time; an active one does not.
ALTER TABLE "coach_assistant_assignments" ADD CONSTRAINT "coach_assistant_assignments_revoked_chk"
  CHECK (("status" = 'revoked') = ("revoked_at" IS NOT NULL));
