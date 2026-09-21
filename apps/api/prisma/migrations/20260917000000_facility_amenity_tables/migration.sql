-- CreateEnum
CREATE TYPE "AmenityCondition" AS ENUM ('good', 'fair', 'poor', 'under_maintenance');

-- CreateEnum
CREATE TYPE "Weekday" AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');

-- CreateEnum
CREATE TYPE "IssueStatus" AS ENUM ('open', 'in_progress', 'resolved');

-- AlterTable
ALTER TABLE "venue_sports" RENAME COLUMN "price_per_hour" TO "rent_per_hour";
ALTER TABLE "venue_sports" ADD COLUMN     "condition" "AmenityCondition" NOT NULL DEFAULT 'good',
ADD COLUMN     "location_label" TEXT;

-- CreateTable
CREATE TABLE "venue_sport_availability" (
    "id" TEXT NOT NULL,
    "venue_sport_id" TEXT NOT NULL,
    "weekday" "Weekday" NOT NULL,
    "open_time" TEXT,
    "close_time" TEXT,
    "is_closed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "venue_sport_availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "venue_sport_issues" (
    "id" TEXT NOT NULL,
    "venue_sport_id" TEXT NOT NULL,
    "reported_by_id" TEXT,
    "description" TEXT NOT NULL,
    "status" "IssueStatus" NOT NULL DEFAULT 'open',
    "reported_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "venue_sport_issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "venue_feedback" (
    "id" TEXT NOT NULL,
    "venue_profile_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "venue_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "venue_sport_availability_venue_sport_id_weekday_key" ON "venue_sport_availability"("venue_sport_id", "weekday");

-- CreateIndex
CREATE UNIQUE INDEX "venue_feedback_venue_profile_id_user_id_key" ON "venue_feedback"("venue_profile_id", "user_id");

-- AddForeignKey
ALTER TABLE "venue_sport_availability" ADD CONSTRAINT "venue_sport_availability_venue_sport_id_fkey" FOREIGN KEY ("venue_sport_id") REFERENCES "venue_sports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_sport_issues" ADD CONSTRAINT "venue_sport_issues_venue_sport_id_fkey" FOREIGN KEY ("venue_sport_id") REFERENCES "venue_sports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_sport_issues" ADD CONSTRAINT "venue_sport_issues_reported_by_id_fkey" FOREIGN KEY ("reported_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_feedback" ADD CONSTRAINT "venue_feedback_venue_profile_id_fkey" FOREIGN KEY ("venue_profile_id") REFERENCES "venue_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_feedback" ADD CONSTRAINT "venue_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
