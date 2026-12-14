-- Admin-managed curricula, levels, coach versions and change requests.
--
--  * sport_curricula: one per sport; its levels are programs (a level of a
--    curriculum is a programs row with sport_curriculum_id/level_number/tier).
--  * programs: level columns (tier, release status, session ranges);
--    duration_weeks becomes optional so an admin can save a draft level
--    before setting the cycle length.
--  * program_versions / program_change_requests / program_change_items: a
--    coach's own version of a level (v1.1, v1.2 ...) and the approval flow.
--  * coach_programs: who assigned the coach, which version they teach, and
--    when they published it (published = live).
-- Existing rows are untouched: every new column is nullable or defaulted.
--
-- Everything above the "Rules Prisma cannot express" banner is Prisma's own
-- migrate-diff output.

-- CreateEnum
CREATE TYPE "LevelTier" AS ENUM ('beginner', 'intermediate', 'advanced', 'tournament');

-- CreateEnum
CREATE TYPE "ProgramReleaseStatus" AS ENUM ('draft', 'released');

-- CreateEnum
CREATE TYPE "ChangeRequestStatus" AS ENUM ('waiting', 'returned', 'approved');

-- CreateEnum
CREATE TYPE "ChangeItemKind" AS ENUM ('skill_target', 'session_minutes', 'sessions_per_week', 'price');

-- CreateEnum
CREATE TYPE "ChangeItemDecision" AS ENUM ('pending', 'accepted', 'rejected');

-- AlterTable
ALTER TABLE "programs" ADD COLUMN     "level_number" INTEGER,
ADD COLUMN     "release_status" "ProgramReleaseStatus" NOT NULL DEFAULT 'draft',
ADD COLUMN     "released_at" TIMESTAMPTZ(3),
ADD COLUMN     "session_minutes_max" INTEGER,
ADD COLUMN     "session_minutes_min" INTEGER,
ADD COLUMN     "sessions_per_week_max" INTEGER,
ADD COLUMN     "sessions_per_week_min" INTEGER,
ADD COLUMN     "sport_curriculum_id" TEXT,
ADD COLUMN     "tier" "LevelTier",
ALTER COLUMN "duration_weeks" DROP NOT NULL;

-- AlterTable
ALTER TABLE "coach_programs" ADD COLUMN     "assigned_by_user_id" TEXT,
ADD COLUMN     "current_version_id" TEXT,
ADD COLUMN     "published_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "sport_curricula" (
    "id" TEXT NOT NULL,
    "sport_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sport_curricula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_versions" (
    "id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "coach_profile_id" TEXT,
    "major" INTEGER NOT NULL DEFAULT 1,
    "minor" INTEGER NOT NULL DEFAULT 0,
    "parent_version_id" TEXT,
    "overrides" JSONB NOT NULL DEFAULT '{}',
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_change_requests" (
    "id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "base_version_id" TEXT NOT NULL,
    "status" "ChangeRequestStatus" NOT NULL DEFAULT 'waiting',
    "coach_note" TEXT,
    "admin_note" TEXT,
    "requested_by_user_id" TEXT,
    "decided_by_user_id" TEXT,
    "decided_at" TIMESTAMPTZ(3),
    "result_version_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "program_change_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_change_items" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "kind" "ChangeItemKind" NOT NULL,
    "skill_id" TEXT,
    "old_value" TEXT,
    "new_value" TEXT NOT NULL,
    "decision" "ChangeItemDecision" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_change_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sport_curricula_sport_id_idx" ON "sport_curricula"("sport_id");

-- CreateIndex
CREATE INDEX "program_versions_program_id_coach_profile_id_idx" ON "program_versions"("program_id", "coach_profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "program_versions_program_id_coach_profile_id_major_minor_key" ON "program_versions"("program_id", "coach_profile_id", "major", "minor");

-- CreateIndex
CREATE UNIQUE INDEX "program_change_requests_result_version_id_key" ON "program_change_requests"("result_version_id");

-- CreateIndex
CREATE INDEX "program_change_requests_status_created_at_idx" ON "program_change_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "program_change_requests_program_id_idx" ON "program_change_requests"("program_id");

-- CreateIndex
CREATE INDEX "program_change_requests_coach_profile_id_status_idx" ON "program_change_requests"("coach_profile_id", "status");

-- CreateIndex
CREATE INDEX "program_change_items_request_id_idx" ON "program_change_items"("request_id");

-- CreateIndex
CREATE INDEX "program_change_items_skill_id_idx" ON "program_change_items"("skill_id");

-- CreateIndex
CREATE INDEX "programs_sport_curriculum_id_idx" ON "programs"("sport_curriculum_id");

-- CreateIndex
CREATE UNIQUE INDEX "programs_sport_curriculum_id_level_number_key" ON "programs"("sport_curriculum_id", "level_number");

-- AddForeignKey
ALTER TABLE "programs" ADD CONSTRAINT "programs_sport_curriculum_id_fkey" FOREIGN KEY ("sport_curriculum_id") REFERENCES "sport_curricula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_programs" ADD CONSTRAINT "coach_programs_assigned_by_user_id_fkey" FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_programs" ADD CONSTRAINT "coach_programs_current_version_id_fkey" FOREIGN KEY ("current_version_id") REFERENCES "program_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sport_curricula" ADD CONSTRAINT "sport_curricula_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sport_curricula" ADD CONSTRAINT "sport_curricula_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_versions" ADD CONSTRAINT "program_versions_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_versions" ADD CONSTRAINT "program_versions_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_versions" ADD CONSTRAINT "program_versions_parent_version_id_fkey" FOREIGN KEY ("parent_version_id") REFERENCES "program_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_versions" ADD CONSTRAINT "program_versions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_change_requests" ADD CONSTRAINT "program_change_requests_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_change_requests" ADD CONSTRAINT "program_change_requests_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_change_requests" ADD CONSTRAINT "program_change_requests_base_version_id_fkey" FOREIGN KEY ("base_version_id") REFERENCES "program_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_change_requests" ADD CONSTRAINT "program_change_requests_requested_by_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_change_requests" ADD CONSTRAINT "program_change_requests_decided_by_user_id_fkey" FOREIGN KEY ("decided_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_change_requests" ADD CONSTRAINT "program_change_requests_result_version_id_fkey" FOREIGN KEY ("result_version_id") REFERENCES "program_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_change_items" ADD CONSTRAINT "program_change_items_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "program_change_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_change_items" ADD CONSTRAINT "program_change_items_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------
-- Rules Prisma cannot express (same convention as the 202611300x migrations)
-- ---------------------------------------------------------------------

-- ---- Sport curricula -----------------------------------------------

-- "One curriculum per sport": at most one that isn't archived.
CREATE UNIQUE INDEX "sport_curricula_one_active_per_sport_idx"
  ON "sport_curricula" ("sport_id") WHERE NOT "is_archived";

-- ---- Levels (programs) ---------------------------------------------

-- A level sets curriculum, number and tier together, or none of them.
ALTER TABLE "programs" ADD CONSTRAINT "programs_level_fields_chk"
  CHECK (
    ("sport_curriculum_id" IS NULL AND "level_number" IS NULL AND "tier" IS NULL)
    OR ("sport_curriculum_id" IS NOT NULL AND "level_number" IS NOT NULL AND "tier" IS NOT NULL)
  );
ALTER TABLE "programs" ADD CONSTRAINT "programs_level_number_chk"
  CHECK ("level_number" IS NULL OR "level_number" > 0);

-- Ranges are well formed ("2–3 per week", "60–75 min").
ALTER TABLE "programs" ADD CONSTRAINT "programs_sessions_per_week_range_chk"
  CHECK (
    ("sessions_per_week_min" IS NULL AND "sessions_per_week_max" IS NULL)
    OR ("sessions_per_week_min" >= 1 AND "sessions_per_week_max" >= "sessions_per_week_min")
  );
ALTER TABLE "programs" ADD CONSTRAINT "programs_session_minutes_range_chk"
  CHECK (
    ("session_minutes_min" IS NULL AND "session_minutes_max" IS NULL)
    OR ("session_minutes_min" >= 1 AND "session_minutes_max" >= "session_minutes_min")
  );

-- Released <=> there is a release time. Only level programs can be released.
ALTER TABLE "programs" ADD CONSTRAINT "programs_release_chk"
  CHECK (
    ("release_status" = 'released') = ("released_at" IS NOT NULL)
    AND ("release_status" = 'draft' OR "sport_curriculum_id" IS NOT NULL)
  );

-- ---- Versions --------------------------------------------------------

-- Exactly one admin version (no coach) per level; coach versions are unique
-- per (level, coach, number) by the Prisma unique.
CREATE UNIQUE INDEX "program_versions_one_admin_version_idx"
  ON "program_versions" ("program_id") WHERE "coach_profile_id" IS NULL;
ALTER TABLE "program_versions" ADD CONSTRAINT "program_versions_number_chk"
  CHECK ("major" >= 1 AND "minor" >= 0);
ALTER TABLE "program_versions" ADD CONSTRAINT "program_versions_overrides_chk"
  CHECK (jsonb_typeof("overrides") = 'object');

-- ---- Change requests -------------------------------------------------

-- One open (waiting) request per coach and level.
CREATE UNIQUE INDEX "program_change_requests_one_waiting_idx"
  ON "program_change_requests" ("program_id", "coach_profile_id") WHERE "status" = 'waiting';

-- Waiting <=> not decided yet.
ALTER TABLE "program_change_requests" ADD CONSTRAINT "program_change_requests_decided_chk"
  CHECK (("status" = 'waiting') = ("decided_at" IS NULL));

-- Sending back needs a note to the coach.
ALTER TABLE "program_change_requests" ADD CONSTRAINT "program_change_requests_returned_note_chk"
  CHECK ("status" <> 'returned' OR length(btrim(coalesce("admin_note", ''))) > 0);

-- Only a skill-benchmark item names a skill.
ALTER TABLE "program_change_items" ADD CONSTRAINT "program_change_items_skill_chk"
  CHECK (("kind" = 'skill_target') = ("skill_id" IS NOT NULL));

-- ---- Audit trail -----------------------------------------------------

-- Every new table gets the row-change audit trigger.
SELECT audit_attach_all();
