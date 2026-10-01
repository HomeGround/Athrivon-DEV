-- AlterTable
ALTER TABLE "coach_profiles" ADD COLUMN     "is_verified" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "neighborhoods" (
    "id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "neighborhoods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_feedback" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "athlete_profile_id" TEXT NOT NULL,
    "coaching_quality_rating" INTEGER NOT NULL,
    "communication_rating" INTEGER NOT NULL,
    "punctuality_rating" INTEGER NOT NULL,
    "value_for_money_rating" INTEGER NOT NULL,
    "overall_rating" DOUBLE PRECISION NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_venues" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "venue_profile_id" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_venues_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "neighborhoods_city_id_name_key" ON "neighborhoods"("city_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "coach_feedback_coach_profile_id_athlete_profile_id_key" ON "coach_feedback"("coach_profile_id", "athlete_profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "coach_venues_coach_profile_id_venue_profile_id_key" ON "coach_venues"("coach_profile_id", "venue_profile_id");

-- AddForeignKey
ALTER TABLE "neighborhoods" ADD CONSTRAINT "neighborhoods_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_feedback" ADD CONSTRAINT "coach_feedback_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_feedback" ADD CONSTRAINT "coach_feedback_athlete_profile_id_fkey" FOREIGN KEY ("athlete_profile_id") REFERENCES "athlete_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_venues" ADD CONSTRAINT "coach_venues_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_venues" ADD CONSTRAINT "coach_venues_venue_profile_id_fkey" FOREIGN KEY ("venue_profile_id") REFERENCES "venue_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
