-- A venue picks its name from the community catalogue at signup. If the name
-- is not there it registers as "Other" and types it: that text is kept, the
-- venue is flagged for an admin, and the admin later adds the name to the
-- catalogue and links it (setting community_id). Until then no athlete is
-- matched to the venue. Also keeps catalogue names consistent regardless of
-- letter casing.

-- AlterTable
ALTER TABLE "venue_profiles" ADD COLUMN     "community_linked_at" TIMESTAMPTZ(3),
ADD COLUMN     "community_name_entered" TEXT,
ADD COLUMN     "community_review_requested_at" TIMESTAMPTZ(3);

-- Rules Prisma cannot express.

-- A typed name, when present, is not blank, and a review request always has
-- the typed name it is about.
ALTER TABLE "venue_profiles" ADD CONSTRAINT "venue_profiles_community_name_entered_check"
  CHECK ("community_name_entered" IS NULL OR btrim("community_name_entered") <> '');

ALTER TABLE "venue_profiles" ADD CONSTRAINT "venue_profiles_review_needs_name_check"
  CHECK ("community_review_requested_at" IS NULL OR "community_name_entered" IS NOT NULL);

-- Catalogue names are unique per neighborhood ignoring letter case and
-- surrounding spaces, so "ASBL Loft" and "asbl loft " cannot both exist.
-- (The existing unique index on (neighborhood_id, name) is case-sensitive.)
CREATE UNIQUE INDEX "communities_neighborhood_id_lower_name_key"
  ON "communities" ("neighborhood_id", lower(btrim("name")));
