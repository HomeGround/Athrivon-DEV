-- CreateEnum
CREATE TYPE "PromoKind" AS ENUM ('percent', 'flat');

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "failure_reason" TEXT,
ADD COLUMN     "method" TEXT;

-- AlterTable
ALTER TABLE "program_purchases" ADD COLUMN     "cancel_reason" TEXT,
ADD COLUMN     "discount_minor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "expires_at" TIMESTAMPTZ(3),
ADD COLUMN     "list_price_minor" INTEGER,
ADD COLUMN     "promo_code_id" TEXT;

-- CreateTable
CREATE TABLE "promo_codes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "kind" "PromoKind" NOT NULL,
    "value" INTEGER NOT NULL,
    "max_discount_minor" INTEGER,
    "min_price_minor" INTEGER,
    "valid_from" TIMESTAMPTZ(3),
    "valid_until" TIMESTAMPTZ(3),
    "max_redemptions" INTEGER,
    "max_per_user" INTEGER NOT NULL DEFAULT 1,
    "sport_id" TEXT,
    "program_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promo_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_programs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "coach_program_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_programs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "promo_codes_code_key" ON "promo_codes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "saved_programs_user_id_coach_program_id_key" ON "saved_programs"("user_id", "coach_program_id");

-- CreateIndex
CREATE INDEX "program_purchases_purchased_by_user_id_status_idx" ON "program_purchases"("purchased_by_user_id", "status");

-- CreateIndex
CREATE INDEX "program_purchases_promo_code_id_idx" ON "program_purchases"("promo_code_id");

-- CreateIndex
CREATE INDEX "program_purchases_status_expires_at_idx" ON "program_purchases"("status", "expires_at");

-- AddForeignKey
ALTER TABLE "program_purchases" ADD CONSTRAINT "program_purchases_promo_code_id_fkey" FOREIGN KEY ("promo_code_id") REFERENCES "promo_codes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_programs" ADD CONSTRAINT "saved_programs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_programs" ADD CONSTRAINT "saved_programs_coach_program_id_fkey" FOREIGN KEY ("coach_program_id") REFERENCES "coach_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Rules Prisma cannot express.
-- ---------------------------------------------------------------------------

-- One session per day per purchase (the athlete's calendar day in India time).
-- Cancelled and rescheduled sessions don't count, so the day is free again.
CREATE UNIQUE INDEX "sessions_one_per_day_per_purchase"
  ON "sessions" ("purchase_id", (("start_at" AT TIME ZONE 'Asia/Kolkata')::date))
  WHERE "purchase_id" IS NOT NULL AND "status" IN ('booked', 'completed', 'no_show');

-- An athlete can't hold two live purchases of the same level with the same
-- coach (one waiting for payment or active). A second tap returns the first.
CREATE UNIQUE INDEX "program_purchases_one_live_per_athlete_program_coach"
  ON "program_purchases" ("athlete_profile_id", "program_id", "coach_profile_id")
  WHERE "status" IN ('pending_payment', 'active');

ALTER TABLE "program_purchases" ADD CONSTRAINT "program_purchases_money_check"
  CHECK (
    "price_minor" >= 0
    AND "discount_minor" >= 0
    AND ("list_price_minor" IS NULL OR "list_price_minor" = "price_minor" + "discount_minor")
  );

ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_code_upper_check"
  CHECK ("code" = upper("code") AND length("code") BETWEEN 3 AND 32);
ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_value_check"
  CHECK (
    ("kind" = 'percent' AND "value" BETWEEN 1 AND 100)
    OR ("kind" = 'flat' AND "value" >= 1)
  );
ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_limits_check"
  CHECK (
    ("max_discount_minor" IS NULL OR "max_discount_minor" >= 1)
    AND ("min_price_minor" IS NULL OR "min_price_minor" >= 0)
    AND ("max_redemptions" IS NULL OR "max_redemptions" >= 1)
    AND "max_per_user" >= 1
    AND ("valid_from" IS NULL OR "valid_until" IS NULL OR "valid_until" > "valid_from")
  );

-- Every new table gets the audit trigger.
SELECT audit_attach_all();
