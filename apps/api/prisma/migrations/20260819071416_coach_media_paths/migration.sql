-- Rename: coach profile avatar/cover and media item URL columns now hold a
-- GCS object path (source of truth), not a full URL — the API derives the
-- public URL from the path at the response boundary. Plain renames, so
-- existing values are preserved as-is; any row that currently holds a
-- manually-pasted full URL will need to be re-uploaded via the new picker
-- to render correctly (its old value is now sitting in a "path" column).
ALTER TABLE "coach_profiles" RENAME COLUMN "avatar_url" TO "avatar_path";
ALTER TABLE "coach_profiles" RENAME COLUMN "cover_image_url" TO "cover_image_path";
ALTER TABLE "coach_media_items" RENAME COLUMN "url" TO "path";
