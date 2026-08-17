-- AlterTable
ALTER TABLE "coach_profiles" DROP COLUMN "experience_years",
DROP COLUMN "price_per_session",
DROP COLUMN "primary_sport",
ALTER COLUMN "location" DROP NOT NULL;

-- CreateTable
CREATE TABLE "coach_sports" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "sport" TEXT NOT NULL,
    "experience_years" INTEGER NOT NULL,
    "price_per_session" INTEGER NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_sports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "coach_sports_coach_profile_id_sport_key" ON "coach_sports"("coach_profile_id", "sport");

-- AddForeignKey
ALTER TABLE "coach_sports" ADD CONSTRAINT "coach_sports_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

