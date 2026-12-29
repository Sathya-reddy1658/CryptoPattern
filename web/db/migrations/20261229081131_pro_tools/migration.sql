CREATE TABLE "alert_settings" (
	"user_id" text PRIMARY KEY,
	"signal_emails" boolean NOT NULL,
	"locale" text NOT NULL,
	"enabled_at" timestamp(3) with time zone
);
--> statement-breakpoint
CREATE TABLE "journal_trades" (
	"user_id" text,
	"id" uuid,
	"market" text NOT NULL,
	"direction" text NOT NULL,
	"opened_at" timestamp(3) with time zone NOT NULL,
	"closed_at" timestamp(3) with time zone,
	"entry" text NOT NULL,
	"exit" text,
	"stop" text,
	"amount" double precision,
	"fees" double precision,
	"setup" text,
	"mistakes" text[] DEFAULT '{}'::text[] NOT NULL,
	"note" text,
	"signal_id" uuid,
	"paper" boolean DEFAULT false NOT NULL,
	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "journal_trades_pkey" PRIMARY KEY("user_id","id"),
	CONSTRAINT "journal_trades_closed_check" CHECK (("closed_at" is null) = ("exit" is null))
);
--> statement-breakpoint
CREATE TABLE "level_completions" (
	"user_id" text,
	"level" integer,
	"completed_at" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "level_completions_pkey" PRIMARY KEY("user_id","level")
);
--> statement-breakpoint
CREATE TABLE "pro_lessons" (
	"slug" text,
	"locale" text,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"updated_at" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "pro_lessons_pkey" PRIMARY KEY("slug","locale")
);
--> statement-breakpoint
CREATE TABLE "risk_settings" (
	"user_id" text PRIMARY KEY,
	"account_size" double precision NOT NULL,
	"risk_per_trade" double precision NOT NULL,
	"fees_rate" double precision NOT NULL,
	"leverage" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "signal_emails" (
	"user_id" text,
	"sequence" integer,
	"attempts" integer NOT NULL,
	"claimed_at" timestamp(3) with time zone NOT NULL,
	"sent_at" timestamp(3) with time zone,
	CONSTRAINT "signal_emails_pkey" PRIMARY KEY("user_id","sequence")
);
--> statement-breakpoint
CREATE TABLE "trade_breakdowns" (
	"signal_id" uuid PRIMARY KEY,
	"title" text NOT NULL,
	"plan" text NOT NULL,
	"what_happened" text NOT NULL,
	"takeaway" text NOT NULL,
	"lesson_slug" text,
	"published_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "journal_trades_opened_idx" ON "journal_trades" ("user_id","opened_at");--> statement-breakpoint
CREATE INDEX "signal_emails_claimed_idx" ON "signal_emails" ("claimed_at");--> statement-breakpoint
CREATE INDEX "trade_breakdowns_published_idx" ON "trade_breakdowns" ("published_at");--> statement-breakpoint
ALTER TABLE "alert_settings" ADD CONSTRAINT "alert_settings_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "journal_trades" ADD CONSTRAINT "journal_trades_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "level_completions" ADD CONSTRAINT "level_completions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "risk_settings" ADD CONSTRAINT "risk_settings_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "signal_emails" ADD CONSTRAINT "signal_emails_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "trade_breakdowns" ADD CONSTRAINT "trade_breakdowns_signal_id_signals_id_fkey" FOREIGN KEY ("signal_id") REFERENCES "signals"("id") ON DELETE CASCADE;