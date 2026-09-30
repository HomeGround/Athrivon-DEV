-- AlterTable
ALTER TABLE "users" ADD COLUMN "is_parent" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "athlete_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "is_self" BOOLEAN NOT NULL DEFAULT false,
    "full_name" TEXT NOT NULL,
    "avatar_path" TEXT,
    "date_of_birth" TIMESTAMP(3),
    "gender" TEXT,
    "city_id" TEXT,
    "emergency_contact" TEXT,
    "emergency_phone" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "athlete_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "athlete_profiles_user_id_idx" ON "athlete_profiles"("user_id");

-- AddForeignKey
ALTER TABLE "athlete_profiles" ADD CONSTRAINT "athlete_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_profiles" ADD CONSTRAINT "athlete_profiles_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
