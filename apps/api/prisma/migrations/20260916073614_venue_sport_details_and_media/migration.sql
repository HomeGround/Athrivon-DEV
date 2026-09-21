/*
  Warnings:

  - Added the required column `price_per_hour` to the `venue_sports` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `venue_sports` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "VenueMediaType" AS ENUM ('image', 'video');

-- AlterTable
ALTER TABLE "venue_sports" ADD COLUMN     "facility_count" INTEGER,
ADD COLUMN     "price_per_hour" INTEGER NOT NULL,
ADD COLUMN     "sort_order" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updated_at" TIMESTAMP(3) NOT NULL;

-- CreateTable
CREATE TABLE "venue_media_items" (
    "id" TEXT NOT NULL,
    "venue_profile_id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "type" "VenueMediaType" NOT NULL DEFAULT 'image',
    "caption" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "venue_media_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "venue_media_items" ADD CONSTRAINT "venue_media_items_venue_profile_id_fkey" FOREIGN KEY ("venue_profile_id") REFERENCES "venue_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
