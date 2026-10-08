-- CoachProfile now has a single address (permanent residential address)
-- instead of separate primary/temporary work addresses. Rename the primary
-- address columns in place (preserves existing data) and drop the
-- temporary address columns entirely.

ALTER TABLE "coach_profiles" RENAME COLUMN "primary_address_street" TO "address_street";
ALTER TABLE "coach_profiles" RENAME COLUMN "primary_address_locality" TO "address_locality";
ALTER TABLE "coach_profiles" RENAME COLUMN "primary_address_city" TO "address_city";
ALTER TABLE "coach_profiles" RENAME COLUMN "primary_address_state" TO "address_state";
ALTER TABLE "coach_profiles" RENAME COLUMN "primary_address_country" TO "address_country";
ALTER TABLE "coach_profiles" RENAME COLUMN "primary_address_zipcode" TO "address_zipcode";

ALTER TABLE "coach_profiles" DROP COLUMN "temporary_address_street";
ALTER TABLE "coach_profiles" DROP COLUMN "temporary_address_locality";
ALTER TABLE "coach_profiles" DROP COLUMN "temporary_address_city";
ALTER TABLE "coach_profiles" DROP COLUMN "temporary_address_state";
ALTER TABLE "coach_profiles" DROP COLUMN "temporary_address_country";
ALTER TABLE "coach_profiles" DROP COLUMN "temporary_address_zipcode";
