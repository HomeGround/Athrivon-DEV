-- Catalog of residential communities/apartment complexes within a
-- neighborhood (e.g. "Rajapushpa Green Dale" within Tellapur). Data only for
-- now — no coach affiliation link exists yet, see the model's doc comment.

CREATE TABLE "communities" (
    "id" TEXT NOT NULL,
    "neighborhood_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communities_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "communities_neighborhood_id_name_key" ON "communities"("neighborhood_id", "name");

ALTER TABLE "communities" ADD CONSTRAINT "communities_neighborhood_id_fkey" FOREIGN KEY ("neighborhood_id") REFERENCES "neighborhoods"("id") ON DELETE CASCADE ON UPDATE CASCADE;
