-- CreateTable
CREATE TABLE "sports" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cities" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sports_name_key" ON "sports"("name");

-- CreateIndex
CREATE UNIQUE INDEX "sports_slug_key" ON "sports"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "cities_name_key" ON "cities"("name");

-- SeedData: initial catalog values, migrated in from the hardcoded
-- sportOptions/cityOptions arrays that previously lived in the web app.
INSERT INTO "sports" ("id", "name", "slug", "sort_order", "updated_at") VALUES
    (gen_random_uuid()::text, 'Roller Skating', 'roller-skating', 0, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Swimming', 'swimming', 1, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Badminton', 'badminton', 2, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Tennis', 'tennis', 3, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Basketball', 'basketball', 4, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Table Tennis', 'table-tennis', 5, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Billiards', 'billiards', 6, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Pickleball', 'pickleball', 7, CURRENT_TIMESTAMP);

INSERT INTO "cities" ("id", "name", "sort_order", "updated_at") VALUES
    (gen_random_uuid()::text, 'Mumbai', 0, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Delhi', 1, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Bangalore', 2, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Hyderabad', 3, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Chennai', 4, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Kolkata', 5, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Pune', 6, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Ahmedabad', 7, CURRENT_TIMESTAMP);

-- AlterTable: coach_profiles.location -> coach_profiles.city_id
ALTER TABLE "coach_profiles" ADD COLUMN "city_id" TEXT;

-- Backfill: match each coach's existing free-text location to the seeded city
UPDATE "coach_profiles"
SET "city_id" = "cities"."id"
FROM "cities"
WHERE "coach_profiles"."location" = "cities"."name";

ALTER TABLE "coach_profiles" DROP COLUMN "location";

-- AddForeignKey
ALTER TABLE "coach_profiles" ADD CONSTRAINT "coach_profiles_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: coach_sports.sport -> coach_sports.sport_id
ALTER TABLE "coach_sports" ADD COLUMN "sport_id" TEXT;

-- Backfill: match each coach's existing free-text sport to the seeded sport
UPDATE "coach_sports"
SET "sport_id" = "sports"."id"
FROM "sports"
WHERE "coach_sports"."sport" = "sports"."name";

ALTER TABLE "coach_sports" ALTER COLUMN "sport_id" SET NOT NULL;

-- DropIndex
DROP INDEX "coach_sports_coach_profile_id_sport_key";

ALTER TABLE "coach_sports" DROP COLUMN "sport";

-- CreateIndex
CREATE UNIQUE INDEX "coach_sports_coach_profile_id_sport_id_key" ON "coach_sports"("coach_profile_id", "sport_id");

-- AddForeignKey
ALTER TABLE "coach_sports" ADD CONSTRAINT "coach_sports_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
