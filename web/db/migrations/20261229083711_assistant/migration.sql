CREATE TABLE "assistant_spend" (
	"day" text PRIMARY KEY,
	"nano_dollars" bigint DEFAULT 0 NOT NULL,
	"calls" integer DEFAULT 0 NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"problem" text,
	"problem_at" timestamp(3) with time zone
);
--> statement-breakpoint
CREATE TABLE "assistant_usage" (
	"subject" text PRIMARY KEY,
	"day" text NOT NULL,
	"questions" integer NOT NULL,
	"runs" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "search_passages" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "search_passages_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"locale" text NOT NULL,
	"access" text NOT NULL,
	"path" text NOT NULL,
	"title" text NOT NULL,
	"position" integer NOT NULL,
	"heading" text NOT NULL,
	"body" text NOT NULL,
	"fingerprint" text NOT NULL,
	"words" tsvector GENERATED ALWAYS AS (setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', heading), 'B') || setweight(to_tsvector('english', body), 'D')) STORED NOT NULL
);
--> statement-breakpoint
CREATE INDEX "search_passages_words_idx" ON "search_passages" USING gin ("words");--> statement-breakpoint
CREATE INDEX "search_passages_path_idx" ON "search_passages" ("path");