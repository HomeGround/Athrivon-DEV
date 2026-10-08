-- Many-to-many: which catalog neighborhoods a coach actually provides
-- coaching in (their "serviceable areas"). Replaces the old free-text
-- match against CoachProfile.addressLocality for the Elite Coaches
-- directory's Neighborhood filter and the public profile's neighborhood
-- badges.

CREATE TABLE "coach_serviceable_areas" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "neighborhood_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_serviceable_areas_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "coach_serviceable_areas_coach_profile_id_neighborhood_id_key" ON "coach_serviceable_areas"("coach_profile_id", "neighborhood_id");

ALTER TABLE "coach_serviceable_areas" ADD CONSTRAINT "coach_serviceable_areas_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "coach_serviceable_areas" ADD CONSTRAINT "coach_serviceable_areas_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE CASCADE ON UPDATE CASCADE;
