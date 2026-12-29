CREATE TABLE "paper_accounts" (
	"user_id" text PRIMARY KEY,
	"started_at" timestamp(3) with time zone NOT NULL,
	"guest_imported_at" timestamp(3) with time zone
);
--> statement-breakpoint
CREATE TABLE "paper_fills" (
	"user_id" text,
	"trade_id" uuid,
	"number" integer,
	"kind" text NOT NULL,
	"at" timestamp(3) with time zone NOT NULL,
	"price" numeric NOT NULL,
	"qty" numeric NOT NULL,
	"fee" numeric NOT NULL,
	"pnl" numeric NOT NULL,
	"target" integer,
	"seen_on" text NOT NULL,
	"unclear" boolean NOT NULL,
	"action_id" uuid,
	CONSTRAINT "paper_fills_pkey" PRIMARY KEY("user_id","trade_id","number")
);
--> statement-breakpoint
CREATE TABLE "paper_trades" (
	"user_id" text,
	"id" uuid,
	"symbol" text NOT NULL,
	"side" text NOT NULL,
	"type" text NOT NULL,
	"status" text NOT NULL,
	"price" numeric,
	"leverage" integer NOT NULL,
	"margin" numeric NOT NULL,
	"start_margin" numeric NOT NULL,
	"trail" boolean NOT NULL,
	"stop" numeric,
	"first_stop" numeric,
	"targets" jsonb NOT NULL,
	"qty" numeric NOT NULL,
	"remaining" numeric NOT NULL,
	"entry" numeric,
	"liquidation" numeric,
	"realised" numeric NOT NULL,
	"fees" numeric NOT NULL,
	"created_at" timestamp(3) with time zone NOT NULL,
	"opened_at" timestamp(3) with time zone,
	"closed_at" timestamp(3) with time zone,
	"checked_until" bigint NOT NULL,
	"signal_id" uuid,
	"setup" text,
	"imported" boolean NOT NULL,
	"revision" integer NOT NULL,
	CONSTRAINT "paper_trades_pkey" PRIMARY KEY("user_id","id"),
	CONSTRAINT "paper_trades_status_check" CHECK ("status" in ('pending', 'open', 'closed', 'cancelled')),
	CONSTRAINT "paper_trades_money_check" CHECK ("margin" >= 0 and "remaining" >= 0 and "remaining" <= "qty")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "paper_fills_entry_idx" ON "paper_fills" ("user_id","trade_id") WHERE "kind" = 'entry';--> statement-breakpoint
CREATE UNIQUE INDEX "paper_fills_target_idx" ON "paper_fills" ("user_id","trade_id","target") WHERE "target" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "paper_fills_action_idx" ON "paper_fills" ("user_id","trade_id","action_id") WHERE "action_id" is not null;--> statement-breakpoint
CREATE INDEX "paper_trades_status_idx" ON "paper_trades" ("user_id","status","closed_at");--> statement-breakpoint
ALTER TABLE "paper_accounts" ADD CONSTRAINT "paper_accounts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "paper_fills" ADD CONSTRAINT "paper_fills_user_id_trade_id_paper_trades_user_id_id_fkey" FOREIGN KEY ("user_id","trade_id") REFERENCES "paper_trades"("user_id","id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "paper_trades" ADD CONSTRAINT "paper_trades_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;