-- Admin access and platform logs.
--
--  * users: is_root_admin (the terminal-created first admin) and
--    deactivated_at (removed admins stay in the table so history still points
--    at them).
--  * admin_invites: emailed one-hour invites for further admins.
--  * request_log, audit_row_changes, auth_events: append-only logs, partitioned
--    by month, kept forever. audit_row_changes is filled by a trigger that is
--    attached to every table (audit_attach_all) so no change goes unrecorded.
--
-- Everything above the "Rules Prisma cannot express" banner is Prisma's own
-- migrate-diff output (the log tables only gain PARTITION BY).

-- CreateEnum
CREATE TYPE "AdminInviteStatus" AS ENUM ('pending', 'accepted', 'revoked');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "deactivated_at" TIMESTAMPTZ(3),
ADD COLUMN     "is_root_admin" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "admin_invites" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "status" "AdminInviteStatus" NOT NULL DEFAULT 'pending',
    "invited_by_user_id" TEXT,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "last_sent_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "send_count" INTEGER NOT NULL DEFAULT 1,
    "accepted_at" TIMESTAMPTZ(3),
    "accepted_user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_invites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "request_log" (
    "id" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "request_id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "actor_email" TEXT,
    "actor_role" TEXT,
    "ip" TEXT,
    "user_agent" TEXT,
    "client" TEXT,
    "origin" TEXT,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "route" TEXT,
    "status_code" INTEGER NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "error_message" TEXT,

    CONSTRAINT "request_log_pkey" PRIMARY KEY ("id","occurred_at")
) PARTITION BY RANGE ("occurred_at");

-- CreateTable
CREATE TABLE "audit_row_changes" (
    "id" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "request_id" TEXT,
    "actor_user_id" TEXT,
    "db_role" TEXT NOT NULL,
    "tx_id" BIGINT NOT NULL,
    "table_name" TEXT NOT NULL,
    "row_id" TEXT,
    "operation" TEXT NOT NULL,
    "changed_columns" TEXT[],
    "old_values" JSONB,
    "new_values" JSONB,

    CONSTRAINT "audit_row_changes_pkey" PRIMARY KEY ("id","occurred_at")
) PARTITION BY RANGE ("occurred_at");

-- CreateTable
CREATE TABLE "auth_events" (
    "id" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "event" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "user_id" TEXT,
    "email" TEXT,
    "ip" TEXT,
    "user_agent" TEXT,
    "source" TEXT NOT NULL DEFAULT 'api',
    "source_ref" TEXT,
    "details" JSONB,

    CONSTRAINT "auth_events_pkey" PRIMARY KEY ("id","occurred_at")
) PARTITION BY RANGE ("occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "admin_invites_token_hash_key" ON "admin_invites"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "admin_invites_accepted_user_id_key" ON "admin_invites"("accepted_user_id");

-- CreateIndex
CREATE INDEX "admin_invites_email_idx" ON "admin_invites"("email");

-- CreateIndex
CREATE INDEX "admin_invites_status_expires_at_idx" ON "admin_invites"("status", "expires_at");

-- CreateIndex
CREATE INDEX "request_log_occurred_at_idx" ON "request_log"("occurred_at" DESC);

-- CreateIndex
CREATE INDEX "request_log_actor_user_id_occurred_at_idx" ON "request_log"("actor_user_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "request_log_request_id_idx" ON "request_log"("request_id");

-- CreateIndex
CREATE INDEX "request_log_status_code_occurred_at_idx" ON "request_log"("status_code", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "audit_row_changes_occurred_at_idx" ON "audit_row_changes"("occurred_at" DESC);

-- CreateIndex
CREATE INDEX "audit_row_changes_table_name_row_id_occurred_at_idx" ON "audit_row_changes"("table_name", "row_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "audit_row_changes_actor_user_id_occurred_at_idx" ON "audit_row_changes"("actor_user_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "audit_row_changes_request_id_idx" ON "audit_row_changes"("request_id");

-- CreateIndex
CREATE INDEX "auth_events_occurred_at_idx" ON "auth_events"("occurred_at" DESC);

-- CreateIndex
CREATE INDEX "auth_events_user_id_occurred_at_idx" ON "auth_events"("user_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "auth_events_event_occurred_at_idx" ON "auth_events"("event", "occurred_at" DESC);

-- AddForeignKey
ALTER TABLE "admin_invites" ADD CONSTRAINT "admin_invites_invited_by_user_id_fkey" FOREIGN KEY ("invited_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_invites" ADD CONSTRAINT "admin_invites_accepted_user_id_fkey" FOREIGN KEY ("accepted_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------------
-- Rules Prisma cannot express (same convention as the 202611300x migrations)
-- ---------------------------------------------------------------------

-- ---- Root admin ------------------------------------------------------

-- Only an admin can be the root admin, and there can only be one.
ALTER TABLE "users" ADD CONSTRAINT "users_root_admin_is_admin_chk"
  CHECK (NOT "is_root_admin" OR "role" = 'admin');
CREATE UNIQUE INDEX "users_single_root_admin_idx" ON "users" ("is_root_admin") WHERE "is_root_admin";

-- The root admin can't be deleted, demoted, un-flagged or deactivated by the
-- app (or anyone with plain SQL access) — only by the terminal command, which
-- sets app.allow_root_change = 'on' for its own transaction. Ordinary edits
-- (name, mobile, updated_at) are still allowed.
CREATE FUNCTION protect_root_admin() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."is_root_admin" AND coalesce(current_setting('app.allow_root_change', true), '') <> 'on' THEN
    IF TG_OP = 'DELETE'
       OR NEW."role" IS DISTINCT FROM OLD."role"
       OR NEW."is_root_admin" IS DISTINCT FROM OLD."is_root_admin"
       OR NEW."deactivated_at" IS DISTINCT FROM OLD."deactivated_at" THEN
      RAISE EXCEPTION 'The root admin can only be changed or removed from the terminal'
        USING ERRCODE = 'restrict_violation';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER "users_protect_root_admin_trg"
  BEFORE UPDATE OR DELETE ON "users"
  FOR EACH ROW EXECUTE FUNCTION protect_root_admin();

-- ---- Admin invites ---------------------------------------------------

-- One pending invite per email (matched case-insensitively).
CREATE UNIQUE INDEX "admin_invites_one_pending_per_email_idx"
  ON "admin_invites" (lower("email")) WHERE "status" = 'pending';

-- Accepted <=> there is an acceptance time.
ALTER TABLE "admin_invites" ADD CONSTRAINT "admin_invites_accepted_chk"
  CHECK (("status" = 'accepted') = ("accepted_at" IS NOT NULL));

-- ---- Log tables: append-only ----------------------------------------

CREATE FUNCTION log_tables_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only: % is not allowed', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'restrict_violation';
END $$;

-- Row triggers on a partitioned table are copied onto every partition,
-- including ones created later.
CREATE TRIGGER "request_log_append_only_trg" BEFORE UPDATE OR DELETE ON "request_log"
  FOR EACH ROW EXECUTE FUNCTION log_tables_append_only();
CREATE TRIGGER "audit_row_changes_append_only_trg" BEFORE UPDATE OR DELETE ON "audit_row_changes"
  FOR EACH ROW EXECUTE FUNCTION log_tables_append_only();
CREATE TRIGGER "auth_events_append_only_trg" BEFORE UPDATE OR DELETE ON "auth_events"
  FOR EACH ROW EXECUTE FUNCTION log_tables_append_only();

CREATE TRIGGER "request_log_no_truncate_trg" BEFORE TRUNCATE ON "request_log"
  FOR EACH STATEMENT EXECUTE FUNCTION log_tables_append_only();
CREATE TRIGGER "audit_row_changes_no_truncate_trg" BEFORE TRUNCATE ON "audit_row_changes"
  FOR EACH STATEMENT EXECUTE FUNCTION log_tables_append_only();
CREATE TRIGGER "auth_events_no_truncate_trg" BEFORE TRUNCATE ON "auth_events"
  FOR EACH STATEMENT EXECUTE FUNCTION log_tables_append_only();

-- One authentication event copied from Supabase can only be stored once.
CREATE UNIQUE INDEX "auth_events_source_ref_idx"
  ON "auth_events" ("source", "source_ref", "occurred_at") WHERE "source_ref" IS NOT NULL;

-- ---- Monthly partitions ---------------------------------------------

-- Anything outside the created months lands here instead of failing the write.
CREATE TABLE "request_log_default" PARTITION OF "request_log" DEFAULT;
CREATE TABLE "audit_row_changes_default" PARTITION OF "audit_row_changes" DEFAULT;
CREATE TABLE "auth_events_default" PARTITION OF "auth_events" DEFAULT;

-- Creates last month .. months_ahead months from now for every log table
-- (UTC month boundaries), and puts the no-truncate trigger on each partition
-- (TRUNCATE on a partition does not fire the parent's trigger). Safe to run
-- repeatedly; the API runs it at startup and once a day.
CREATE FUNCTION ensure_log_partitions(months_ahead integer DEFAULT 12) RETURNS integer
LANGUAGE plpgsql AS $$
DECLARE
  parent text;
  m date;
  part text;
  created integer := 0;
BEGIN
  FOREACH parent IN ARRAY ARRAY['request_log', 'audit_row_changes', 'auth_events'] LOOP
    FOR i IN -1..months_ahead LOOP
      m := (date_trunc('month', timezone('UTC', now())) + make_interval(months => i))::date;
      part := parent || '_' || to_char(m, 'YYYY_MM');
      IF to_regclass(format('public.%I', part)) IS NULL THEN
        EXECUTE format(
          'CREATE TABLE public.%I PARTITION OF public.%I FOR VALUES FROM (%L) TO (%L)',
          part, parent,
          to_char(m, 'YYYY-MM-DD') || ' 00:00:00+00',
          to_char((m + interval '1 month')::date, 'YYYY-MM-DD') || ' 00:00:00+00'
        );
        EXECUTE format(
          'CREATE TRIGGER %I BEFORE TRUNCATE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION log_tables_append_only()',
          part || '_no_truncate_trg', part
        );
        created := created + 1;
      END IF;
    END LOOP;
  END LOOP;
  RETURN created;
END $$;

SELECT ensure_log_partitions(12);

-- The default partitions' own truncate guard.
CREATE TRIGGER "request_log_default_no_truncate_trg" BEFORE TRUNCATE ON "request_log_default"
  FOR EACH STATEMENT EXECUTE FUNCTION log_tables_append_only();
CREATE TRIGGER "audit_row_changes_default_no_truncate_trg" BEFORE TRUNCATE ON "audit_row_changes_default"
  FOR EACH STATEMENT EXECUTE FUNCTION log_tables_append_only();
CREATE TRIGGER "auth_events_default_no_truncate_trg" BEFORE TRUNCATE ON "auth_events_default"
  FOR EACH STATEMENT EXECUTE FUNCTION log_tables_append_only();

-- ---- Row-change audit trigger ---------------------------------------

-- Phone numbers keep only their last 4 characters; invite token hashes are
-- redacted. Applied to both sides of every logged change.
CREATE FUNCTION audit_mask_phone(v text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN v IS NULL THEN NULL
    WHEN length(v) <= 4 THEN repeat('•', length(v))
    ELSE repeat('•', length(v) - 4) || right(v, 4)
  END
$$;

CREATE FUNCTION audit_mask_row(j jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  k text;
BEGIN
  IF j IS NULL THEN RETURN NULL; END IF;
  FOREACH k IN ARRAY ARRAY['mobile', 'phone', 'emergency_phone', 'contact_phone'] LOOP
    IF j ? k AND jsonb_typeof(j -> k) = 'string' THEN
      j := jsonb_set(j, ARRAY[k], to_jsonb(audit_mask_phone(j ->> k)));
    END IF;
  END LOOP;
  IF j ? 'token_hash' AND jsonb_typeof(j -> 'token_hash') = 'string' THEN
    j := jsonb_set(j, '{token_hash}', '"[redacted]"');
  END IF;
  RETURN j;
END $$;

-- AFTER INSERT/UPDATE/DELETE row trigger. TG_ARGV[0] is the table's primary
-- key column list (comma separated). The API stamps each transaction with
-- app.request_id / app.actor_user_id; changes made any other way have neither.
-- An UPDATE that changes nothing is not logged; otherwise it stores only the
-- columns that changed.
CREATE FUNCTION audit_row_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  old_j jsonb;
  new_j jsonb;
  row_j jsonb;
  changed text[];
  diff_old jsonb;
  diff_new jsonb;
  rid text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    new_j := to_jsonb(NEW); row_j := new_j;
  ELSIF TG_OP = 'DELETE' THEN
    old_j := to_jsonb(OLD); row_j := old_j;
  ELSE
    old_j := to_jsonb(OLD); new_j := to_jsonb(NEW); row_j := new_j;
    SELECT array_agg(n.key ORDER BY n.key) INTO changed
      FROM jsonb_each(new_j) n WHERE old_j -> n.key IS DISTINCT FROM n.value;
    IF changed IS NULL THEN RETURN NULL; END IF;
    SELECT jsonb_object_agg(n.key, n.value) INTO diff_new FROM jsonb_each(new_j) n WHERE n.key = ANY (changed);
    SELECT jsonb_object_agg(o.key, o.value) INTO diff_old FROM jsonb_each(old_j) o WHERE o.key = ANY (changed);
    old_j := diff_old; new_j := diff_new;
  END IF;

  SELECT string_agg(row_j ->> c, ',') INTO rid FROM unnest(string_to_array(TG_ARGV[0], ',')) AS c;

  INSERT INTO audit_row_changes
    (request_id, actor_user_id, db_role, tx_id, table_name, row_id, operation, changed_columns, old_values, new_values)
  VALUES (
    nullif(current_setting('app.request_id', true), ''),
    nullif(current_setting('app.actor_user_id', true), ''),
    session_user::text,
    txid_current(),
    TG_TABLE_NAME,
    rid,
    TG_OP,
    coalesce(changed, '{}'),
    audit_mask_row(old_j),
    audit_mask_row(new_j)
  );
  RETURN NULL;
END $$;

-- Attaches the audit trigger to every ordinary table that lacks it and
-- returns how many it added. Every migration that creates a table must end
-- with SELECT audit_attach_all(); (the API warns at startup if one is missed).
CREATE FUNCTION audit_attach_all() RETURNS integer LANGUAGE plpgsql AS $$
DECLARE
  t record;
  pk text;
  added integer := 0;
BEGIN
  FOR t IN
    SELECT c.oid, c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND NOT c.relispartition
      AND c.relname NOT IN ('request_log', 'audit_row_changes', 'auth_events', '_prisma_migrations')
      AND NOT EXISTS (
        SELECT 1 FROM pg_trigger g WHERE g.tgrelid = c.oid AND g.tgname = 'audit_row_change_trg'
      )
  LOOP
    SELECT string_agg(a.attname, ',' ORDER BY array_position(i.indkey::int2[], a.attnum))
      INTO pk
      FROM pg_index i
      JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY (i.indkey::int2[])
      WHERE i.indrelid = t.oid AND i.indisprimary;
    EXECUTE format(
      'CREATE TRIGGER audit_row_change_trg AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION audit_row_change(%L)',
      t.relname, coalesce(pk, 'id')
    );
    added := added + 1;
  END LOOP;
  RETURN added;
END $$;

SELECT audit_attach_all();
