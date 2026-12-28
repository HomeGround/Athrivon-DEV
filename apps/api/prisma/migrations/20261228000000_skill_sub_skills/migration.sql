-- Sub-skills move from target_text to description, so target_text holds the
-- benchmark again (what skill_results copy and coaches ask to change).
-- Until now the admin apps kept a skill's sub-skills, one per line, in
-- target_text.
UPDATE "skills"
SET "description" = "target_text",
    "target_text" = NULL
WHERE "target_text" IS NOT NULL
  AND "description" IS NULL;
