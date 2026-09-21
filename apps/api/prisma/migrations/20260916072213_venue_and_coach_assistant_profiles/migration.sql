-- CreateTable
CREATE TABLE "venue_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "description" TEXT,
    "logo_path" TEXT,
    "cover_image_path" TEXT,
    "city_id" TEXT,
    "address_street" TEXT,
    "address_locality" TEXT,
    "address_city" TEXT,
    "address_state" TEXT,
    "address_country" TEXT,
    "address_zipcode" TEXT,
    "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "venue_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "venue_sports" (
    "id" TEXT NOT NULL,
    "venue_profile_id" TEXT NOT NULL,
    "sport_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "venue_sports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_assistant_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_assistant_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_assistant_assignments" (
    "id" TEXT NOT NULL,
    "coach_assistant_profile_id" TEXT NOT NULL,
    "coach_profile_id" TEXT NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_assistant_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "venue_profiles_user_id_key" ON "venue_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "venue_sports_venue_profile_id_sport_id_key" ON "venue_sports"("venue_profile_id", "sport_id");

-- CreateIndex
CREATE UNIQUE INDEX "coach_assistant_profiles_user_id_key" ON "coach_assistant_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "coach_assistant_assignments_coach_assistant_profile_id_coac_key" ON "coach_assistant_assignments"("coach_assistant_profile_id", "coach_profile_id");

-- AddForeignKey
ALTER TABLE "venue_profiles" ADD CONSTRAINT "venue_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_profiles" ADD CONSTRAINT "venue_profiles_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_sports" ADD CONSTRAINT "venue_sports_venue_profile_id_fkey" FOREIGN KEY ("venue_profile_id") REFERENCES "venue_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "venue_sports" ADD CONSTRAINT "venue_sports_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_assistant_profiles" ADD CONSTRAINT "coach_assistant_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_assistant_assignments" ADD CONSTRAINT "coach_assistant_assignments_coach_assistant_profile_id_fkey" FOREIGN KEY ("coach_assistant_profile_id") REFERENCES "coach_assistant_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_assistant_assignments" ADD CONSTRAINT "coach_assistant_assignments_coach_profile_id_fkey" FOREIGN KEY ("coach_profile_id") REFERENCES "coach_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
