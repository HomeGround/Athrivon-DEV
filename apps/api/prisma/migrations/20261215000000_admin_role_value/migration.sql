-- Adds the ADMIN role. This is its own migration because Postgres will not let
-- a new enum value be used (in a constraint, index or default) in the same
-- transaction that adds it; the next migration uses it.
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'admin';
