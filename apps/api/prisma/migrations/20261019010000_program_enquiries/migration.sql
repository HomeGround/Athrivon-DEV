-- CreateTable
CREATE TABLE "program_enquiries" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "sport" TEXT NOT NULL,
    "skill_level" TEXT NOT NULL,
    "preferred_location" TEXT NOT NULL,
    "message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "program_enquiries_pkey" PRIMARY KEY ("id")
);
