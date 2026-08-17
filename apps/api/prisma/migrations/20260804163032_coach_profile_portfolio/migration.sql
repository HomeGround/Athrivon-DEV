/*
  Warnings:

  - You are about to drop the column `certifications` on the `coach_profiles` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "CoachMediaType" AS ENUM ('image', 'video');

-- AlterTable
ALTER TABLE "coach_profiles" DROP COLUMN "certifications",
ADD COLUMN     "avatar_url" TEXT,
ADD COLUMN     "cover_image_url" TEXT,
ADD COLUMN     "headline" TEXT,
ADD COLUMN     "skills" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "coach_experiences" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "location" TEXT,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3),
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_experiences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_certifications" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "issuer" TEXT NOT NULL,
    "issue_year" INTEGER,
    "credential_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_certifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_achievements" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "year" INTEGER,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_media_items" (
    "id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "type" "CoachMediaType" NOT NULL DEFAULT 'image',
    "caption" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_media_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "coach_experiences" ADD CONSTRAINT "coach_experiences_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_certifications" ADD CONSTRAINT "coach_certifications_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_achievements" ADD CONSTRAINT "coach_achievements_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_media_items" ADD CONSTRAINT "coach_media_items_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
