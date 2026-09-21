-- DropForeignKey
ALTER TABLE "venue_sport_availability" DROP CONSTRAINT "venue_sport_availability_venue_sport_id_fkey";

-- DropForeignKey
ALTER TABLE "venue_sport_issues" DROP CONSTRAINT "venue_sport_issues_venue_sport_id_fkey";

-- DropIndex
DROP INDEX "venue_sport_availability_venue_sport_id_weekday_key";

-- AlterTable
ALTER TABLE "venue_sport_availability" DROP COLUMN "venue_sport_id",
ADD COLUMN     "venue_court_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "venue_sport_issues" DROP COLUMN "venue_sport_id",
ADD COLUMN     "venue_court_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "venue_sports" DROP COLUMN "condition",
DROP COLUMN "facility_count",
DROP COLUMN "location_label";

-- CreateTable
CREATE TABLE "venue_sport_courts" (
    "id" TEXT NOT NULL,
    "venue_sport_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "location_label" TEXT,
    "condition" "AmenityCondition" NOT NULL DEFAULT 'good',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "venue_sport_courts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "venue_sport_courts_venue_sport_id_label_key" ON "venue_sport_courts"("venue_sport_id", "label");

-- CreateIndex
CREATE UNIQUE INDEX "venue_sport_availability_venue_court_id_weekday_key" ON "venue_sport_availability"("venue_court_id", "weekday");

-- AddForeignKey
ALTER TABLE "venue_sport_courts" ADD CONSTRAINT "venue_sport_courts_venue_sport_id_fkey" FOREIGN KEY ("venue_sport_id") REFERENCES "venue_sports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_sport_availability" ADD CONSTRAINT "venue_sport_availability_venue_court_id_fkey" FOREIGN KEY ("venue_court_id") REFERENCES "venue_sport_courts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_sport_issues" ADD CONSTRAINT "venue_sport_issues_venue_court_id_fkey" FOREIGN KEY ("venue_court_id") REFERENCES "venue_sport_courts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
