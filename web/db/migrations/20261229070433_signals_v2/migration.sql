-- Version 1 entries use another format and cannot be changed. None are expected; stop rather than guess.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM "signal_log") THEN
    RAISE EXCEPTION 'signal_log already has version 1 entries. Archive them before running this migration.';
  END IF;
END $$;
--> statement-breakpoint
CREATE TABLE "job_claims" (
	"job" text PRIMARY KEY,
	"claimed_at" timestamp(3) with time zone NOT NULL,
	"finished_at" timestamp(3) with time zone
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY,
	"value" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "signals" (
	"id" uuid PRIMARY KEY,
	"sequence" integer NOT NULL UNIQUE,
	"example" boolean NOT NULL,
	"symbol" text NOT NULL,
	"direction" text NOT NULL,
	"status" text NOT NULL,
	"reference_price" text,
	"checked_until" timestamp(3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tickers" (
	"symbol" text PRIMARY KEY,
	"price" double precision NOT NULL,
	"change_24h" double precision NOT NULL,
	"fetched_at" timestamp(3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "waitlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"email" text NOT NULL,
	"list" text NOT NULL,
	"locale" text NOT NULL,
	"consent_version" text NOT NULL,
	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "waitlist_list_check" CHECK ("list" in ('pro', 'app'))
);
--> statement-breakpoint
DROP INDEX "signal_log_signal_kind_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "signal_log_signal_kind_idx" ON "signal_log" ("signal_id","kind") WHERE "kind" <> 'note';--> statement-breakpoint
CREATE INDEX "signal_log_signal_idx" ON "signal_log" ("signal_id","sequence");--> statement-breakpoint
CREATE UNIQUE INDEX "signal_log_one_end_idx" ON "signal_log" ("signal_id") WHERE "kind" in ('tp3', 'stopped', 'breakeven', 'trailing_stop', 'closed_early', 'cancelled', 'expired');--> statement-breakpoint
CREATE INDEX "signals_status_idx" ON "signals" ("status");--> statement-breakpoint
CREATE INDEX "signals_symbol_idx" ON "signals" ("symbol");--> statement-breakpoint
CREATE UNIQUE INDEX "waitlist_email_list_idx" ON "waitlist" ("email","list");--> statement-breakpoint
ALTER TABLE "signal_log" DROP CONSTRAINT "signal_log_kind_check", ADD CONSTRAINT "signal_log_kind_check" CHECK ("kind" in ('created', 'entry', 'tp1', 'tp2', 'tp3', 'stopped', 'breakeven', 'trailing_stop', 'closed_early', 'cancelled', 'expired', 'note'));
--> statement-breakpoint
INSERT INTO "plans" ("key", "name") VALUES ('pro', 'PRO') ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO "settings" ("key", "value") VALUES ('free_active_signals', 2);
--> statement-breakpoint
-- A switch nobody has touched has no row, and then follows the default: on for local work, off everywhere else.
DELETE FROM "feature_flags" WHERE "key" = 'public_signals' AND NOT EXISTS (
  SELECT 1 FROM "audit_log" WHERE "action" = 'flag.set' AND "detail"->>'key' = 'public_signals'
);
