-- The web forms saved only the typed community name. Fill community_id (and
-- the city) where that name matches exactly one community; a name used in two
-- neighborhoods is left for the athlete to pick.
UPDATE "athlete_profiles" AS a
SET "community_id" = u."id", "city_id" = COALESCE(a."city_id", u."city_id")
FROM (
  SELECT lower("communities"."name") AS "name",
         MIN("communities"."id") AS "id",
         MIN("neighborhoods"."city_id") AS "city_id"
  FROM "communities"
  JOIN "neighborhoods" ON "neighborhoods"."id" = "communities"."neighborhood_id"
  WHERE "communities"."is_active"
  GROUP BY lower("communities"."name")
  HAVING COUNT(*) = 1
) AS u
WHERE a."community_id" IS NULL
  AND lower(btrim(a."community_venue_name")) = u."name";
