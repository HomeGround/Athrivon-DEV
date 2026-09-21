-- Two prior migrations (20260919010000_venue_drop_address_city and
-- 20260919020000_coach_drop_primary_address_city) dropped these columns
-- from the dev database, but schema.prisma was reverted to keep them and
-- venue-profile.service.ts / coach-profile.service.ts / users.service.ts
-- still read and write them. Those two migration directories had their
-- migration.sql files deleted (abandoned) without the DB change being
-- reverted, leaving the DB out of sync with schema.prisma — this caused
-- every venueProfile/coachProfile query (including login's /users/me) to
-- fail with "column ... does not exist", which surfaced as venues (and
-- coaches) being bounced back to the login page right after signing in.
-- This migration restores the columns so the DB matches schema.prisma again.

-- AlterTable
ALTER TABLE "venue_profiles" ADD COLUMN IF NOT EXISTS "address_city" TEXT;

-- AlterTable
ALTER TABLE "coach_profiles" ADD COLUMN IF NOT EXISTS "primary_address_city" TEXT;
