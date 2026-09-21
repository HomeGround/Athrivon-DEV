-- Rename "court" terminology to "facility" throughout — a per-sport
-- physical instance (basketball court, swimming lane, billiards table)
-- isn't always literally a "court". Pure renames, no data loss.

-- Table
ALTER TABLE "venue_sport_courts" RENAME TO "venue_sport_facilities";
ALTER TABLE "venue_sport_facilities" RENAME CONSTRAINT "venue_sport_courts_pkey" TO "venue_sport_facilities_pkey";
ALTER INDEX "venue_sport_courts_venue_sport_id_label_key" RENAME TO "venue_sport_facilities_venue_sport_id_label_key";
ALTER TABLE "venue_sport_facilities" RENAME CONSTRAINT "venue_sport_courts_venue_sport_id_fkey" TO "venue_sport_facilities_venue_sport_id_fkey";

-- venue_sport_availability
ALTER TABLE "venue_sport_availability" RENAME COLUMN "venue_court_id" TO "venue_facility_id";
ALTER TABLE "venue_sport_availability" RENAME CONSTRAINT "venue_sport_availability_venue_court_id_fkey" TO "venue_sport_availability_venue_facility_id_fkey";
ALTER INDEX "venue_sport_availability_venue_court_id_weekday_key" RENAME TO "venue_sport_availability_venue_facility_id_weekday_key";

-- venue_sport_issues
ALTER TABLE "venue_sport_issues" RENAME COLUMN "venue_court_id" TO "venue_facility_id";
ALTER TABLE "venue_sport_issues" RENAME CONSTRAINT "venue_sport_issues_venue_court_id_fkey" TO "venue_sport_issues_venue_facility_id_fkey";
