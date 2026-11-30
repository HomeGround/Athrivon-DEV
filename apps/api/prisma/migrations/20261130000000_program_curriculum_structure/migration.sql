-- Curriculum structure: curricula, program_curricula, modules, skills, plus new price/total columns on programs and two lookup indexes.

-- AlterTable
ALTER TABLE "programs" ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'INR',
ADD COLUMN     "price_minor" INTEGER,
ADD COLUMN     "total_sessions" INTEGER,
ALTER COLUMN "sessions_per_week" DROP NOT NULL;

-- CreateTable
CREATE TABLE "curricula" (
    "id" TEXT NOT NULL,
    "sport_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "weeks" INTEGER NOT NULL,
    "sessions_per_week" INTEGER NOT NULL,
    "session_minutes" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "curricula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_curricula" (
    "id" TEXT NOT NULL,
    "program_id" TEXT NOT NULL,
    "curriculum_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_curricula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modules" (
    "id" TEXT NOT NULL,
    "curriculum_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER,
    "sort_order" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skills" (
    "id" TEXT NOT NULL,
    "module_id" TEXT NOT NULL,
    "curriculum_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "target_text" TEXT,
    "sort_order" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skills_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "curricula_sport_id_idx" ON "curricula"("sport_id");

-- CreateIndex
CREATE INDEX "program_curricula_curriculum_id_idx" ON "program_curricula"("curriculum_id");

-- CreateIndex
CREATE UNIQUE INDEX "program_curricula_program_id_curriculum_id_key" ON "program_curricula"("program_id", "curriculum_id");

-- CreateIndex
CREATE UNIQUE INDEX "program_curricula_program_id_sort_order_key" ON "program_curricula"("program_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "modules_curriculum_id_sort_order_key" ON "modules"("curriculum_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "modules_id_curriculum_id_key" ON "modules"("id", "curriculum_id");

-- CreateIndex
CREATE INDEX "skills_curriculum_id_sort_order_idx" ON "skills"("curriculum_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "skills_module_id_sort_order_key" ON "skills"("module_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "skills_id_module_id_curriculum_id_key" ON "skills"("id", "module_id", "curriculum_id");

-- CreateIndex
CREATE INDEX "coach_serviceable_areas_neighborhood_id_coach_profile_id_idx" ON "coach_serviceable_areas"("neighborhood_id", "coach_profile_id");

-- CreateIndex
CREATE INDEX "coach_programs_program_id_idx" ON "coach_programs"("program_id");

-- AddForeignKey
ALTER TABLE "curricula" ADD CONSTRAINT "curricula_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_curricula" ADD CONSTRAINT "program_curricula_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_curricula" ADD CONSTRAINT "program_curricula_curriculum_id_fkey" FOREIGN KEY ("curriculum_id") REFERENCES "curricula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modules" ADD CONSTRAINT "modules_curriculum_id_fkey" FOREIGN KEY ("curriculum_id") REFERENCES "curricula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skills" ADD CONSTRAINT "skills_module_id_curriculum_id_fkey" FOREIGN KEY ("module_id", "curriculum_id") REFERENCES "modules"("id", "curriculum_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma cannot express (the database enforces them, whatever the app does).

ALTER TABLE "curricula" ADD CONSTRAINT "curricula_positive_numbers_check"
  CHECK ("weeks" > 0 AND "sessions_per_week" > 0 AND "session_minutes" > 0);

ALTER TABLE "modules" ADD CONSTRAINT "modules_level_positive_check"
  CHECK ("level" IS NULL OR "level" >= 1);

ALTER TABLE "programs" ADD CONSTRAINT "programs_price_minor_non_negative_check"
  CHECK ("price_minor" IS NULL OR "price_minor" >= 0);

ALTER TABLE "programs" ADD CONSTRAINT "programs_total_sessions_non_negative_check"
  CHECK ("total_sessions" IS NULL OR "total_sessions" >= 0);
