-- Skill result history, current skill status and in-app notifications.

-- CreateEnum
CREATE TYPE "SkillResultValue" AS ENUM ('attained', 'not_attained');

-- CreateTable
CREATE TABLE "skill_results" (
    "id" TEXT NOT NULL,
    "athlete_profile_id" TEXT NOT NULL,
    "purchase_id" TEXT,
    "coach_profile_id" TEXT NOT NULL,
    "skill_id" TEXT NOT NULL,
    "module_id" TEXT NOT NULL,
    "curriculum_id" TEXT NOT NULL,
    "session_id" TEXT,
    "result" "SkillResultValue" NOT NULL,
    "attempts" INTEGER,
    "successes" INTEGER,
    "target_text" TEXT,
    "note" TEXT,
    "tested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skill_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "athlete_skill_status" (
    "athlete_profile_id" TEXT NOT NULL,
    "skill_id" TEXT NOT NULL,
    "status" "SkillResultValue" NOT NULL,
    "attained_at" TIMESTAMPTZ(3),
    "last_tested_at" TIMESTAMPTZ(3) NOT NULL,
    "test_count" INTEGER NOT NULL DEFAULT 0,
    "latest_result_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "athlete_skill_status_pkey" PRIMARY KEY ("athlete_profile_id","skill_id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "data" JSONB,
    "read_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "skill_results_athlete_profile_id_tested_at_idx" ON "skill_results"("athlete_profile_id", "tested_at" DESC);

-- CreateIndex
CREATE INDEX "skill_results_purchase_id_idx" ON "skill_results"("purchase_id");

-- CreateIndex
CREATE INDEX "skill_results_skill_id_idx" ON "skill_results"("skill_id");

-- CreateIndex
CREATE INDEX "athlete_skill_status_skill_id_idx" ON "athlete_skill_status"("skill_id");

-- CreateIndex
CREATE INDEX "athlete_skill_status_latest_result_id_idx" ON "athlete_skill_status"("latest_result_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "skill_results" ADD CONSTRAINT "skill_results_athlete_profile_id_fkey" FOREIGN KEY ("athlete_profile_id") REFERENCES "athlete_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_results" ADD CONSTRAINT "skill_results_purchase_id_fkey" FOREIGN KEY ("purchase_id") REFERENCES "program_purchases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_results" ADD CONSTRAINT "skill_results_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_results" ADD CONSTRAINT "skill_results_skill_id_module_id_curriculum_id_fkey" FOREIGN KEY ("skill_id", "module_id", "curriculum_id") REFERENCES "skills"("id", "module_id", "curriculum_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_results" ADD CONSTRAINT "skill_results_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_skill_status" ADD CONSTRAINT "athlete_skill_status_athlete_profile_id_fkey" FOREIGN KEY ("athlete_profile_id") REFERENCES "athlete_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_skill_status" ADD CONSTRAINT "athlete_skill_status_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_skill_status" ADD CONSTRAINT "athlete_skill_status_latest_result_id_fkey" FOREIGN KEY ("latest_result_id") REFERENCES "skill_results"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma cannot express.

ALTER TABLE "skill_results" ADD CONSTRAINT "skill_results_counts_check"
  CHECK (
    ("attempts" IS NULL OR "attempts" >= 0)
    AND ("successes" IS NULL OR "successes" >= 0)
    AND ("attempts" IS NULL OR "successes" IS NULL OR "successes" <= "attempts")
  );

ALTER TABLE "athlete_skill_status" ADD CONSTRAINT "athlete_skill_status_test_count_check"
  CHECK ("test_count" >= 0);
