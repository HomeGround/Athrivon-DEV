-- Link athletes and venues to the community catalog (a community and its venue are the same place).

-- AlterTable
ALTER TABLE "athlete_profiles" ADD COLUMN     "community_id" TEXT;

-- AlterTable
ALTER TABLE "venue_profiles" ADD COLUMN     "community_id" TEXT;

-- CreateIndex
CREATE INDEX "athlete_profiles_community_id_idx" ON "athlete_profiles"("community_id");

-- CreateIndex
CREATE UNIQUE INDEX "venue_profiles_community_id_key" ON "venue_profiles"("community_id");

-- AddForeignKey
ALTER TABLE "athlete_profiles" ADD CONSTRAINT "athlete_profiles_community_id_fkey" FOREIGN KEY ("community_id") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_profiles" ADD CONSTRAINT "venue_profiles_community_id_fkey" FOREIGN KEY ("community_id") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill athlete_profiles.community_id from the typed community name, but
-- ONLY where exactly one community in the catalog has that name. Names are
-- unique per neighborhood, not globally (e.g. "Aparna Luxor Park" exists in
-- two neighborhoods), so an ambiguous name must be left empty for the
-- athlete to pick again rather than guessed.
UPDATE "athlete_profiles" AS a
SET "community_id" = u."id"
FROM (
  SELECT MIN("id") AS "id", "name"
  FROM "communities"
  GROUP BY "name"
  HAVING COUNT(*) = 1
) AS u
WHERE a."community_id" IS NULL
  AND a."community_venue_name" = u."name";
