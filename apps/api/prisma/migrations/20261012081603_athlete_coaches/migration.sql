-- Many-to-many: an athlete can train under multiple coaches, and a coach
-- can tutor multiple athletes. Schema-only for now — no API/UI wired up,
-- see the model's doc comment.

CREATE TABLE "athlete_coaches" (
    "id" TEXT NOT NULL,
    "athlete_profile_id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "athlete_coaches_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "athlete_coaches_athlete_profile_id_coach_profile_id_key" ON "athlete_coaches"("athlete_profile_id", "coach_profile_id");

ALTER TABLE "athlete_coaches" ADD CONSTRAINT "athlete_coaches_athlete_profile_id_fkey" FOREIGN KEY ("athlete_profile_id") REFERENCES "athlete_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "athlete_coaches" ADD CONSTRAINT "athlete_coaches_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
