import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { CandleInterval, GameGuess, LessonStatus, Locale } from "@/lib/contracts";
import type { SignalPayload } from "@/server/signals/hash";

const time = (name: string) => timestamp(name, { withTimezone: true, precision: 3, mode: "date" });
const ms = (name: string) => bigint(name, { mode: "number" });

/* ---------- Accounts (users, sessions, accounts, verifications follow Better Auth's shape) ---------- */

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    /** Always empty: Better Auth needs the column, we do not collect names. */
    name: text("name").notNull().default(""),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    /** Always null: we do not collect photos. */
    image: text("image"),
    role: text("role").$type<"user" | "admin">().notNull().default("user"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [check("users_role_check", sql`${t.role} in ('user', 'admin')`)],
);

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: userId(),
    expiresAt: time("expires_at").notNull(),
    /** Always null: stripped before saving. */
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: userId(),
    /** Google tokens are stripped before saving. */
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: time("access_token_expires_at"),
    refreshTokenExpiresAt: time("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("accounts_user_idx").on(t.userId),
    uniqueIndex("accounts_provider_account_idx").on(t.providerId, t.accountId),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: time("expires_at").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

export const consents = pgTable(
  "consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    kind: text("kind").notNull(),
    version: text("version").notNull(),
    givenAt: time("given_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("consents_user_kind_version_idx").on(t.userId, t.kind, t.version)],
);

export const deletionTokens = pgTable("deletion_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: userId(),
  expiresAt: time("expires_at").notNull(),
});

/* ---------- Admin two-step login ---------- */

export const adminMfa = pgTable("admin_mfa", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  secretEncrypted: text("secret_encrypted").notNull(),
  /** Null until the first correct code. */
  enabledAt: time("enabled_at"),
  /** Stops the same 30-second code being used twice. */
  lastUsedStep: ms("last_used_step").notNull().default(0),
  recoveryHashes: text("recovery_hashes").array().notNull().default(sql`'{}'::text[]`),
  failedCount: integer("failed_count").notNull().default(0),
  lockedUntil: time("locked_until"),
});

/** Sessions that have passed the second step. */
export const adminSessions = pgTable("admin_sessions", {
  sessionId: text("session_id")
    .primaryKey()
    .references(() => sessions.id, { onDelete: "cascade" }),
  expiresAt: time("expires_at").notNull(),
});

/* ---------- Learning ---------- */

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: userId(),
    lessonSlug: text("lesson_slug").notNull(),
    locale: text("locale").$type<Locale>().notNull(),
    status: text("status").$type<LessonStatus>().notNull(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.lessonSlug] }),
    check("lesson_progress_status_check", sql`${t.status} in ('started', 'completed')`),
  ],
);

export const streaks = pgTable("streaks", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  currentDays: integer("current_days").notNull(),
  longestDays: integer("longest_days").notNull(),
  /** YYYY-MM-DD in India time. */
  lastActiveDate: text("last_active_date").notNull(),
  freezeDaysLeft: integer("freeze_days_left").notNull(),
});

export const quizResults = pgTable(
  "quiz_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    quizId: text("quiz_id").notNull(),
    outcome: text("outcome").notNull(),
    answers: jsonb("answers").$type<Record<string, string>>().notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [index("quiz_results_user_idx").on(t.userId, t.createdAt)],
);

/* ---------- Candle game ---------- */

export const gameRounds = pgTable(
  "game_rounds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Null for players without an account. */
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    interval: text("interval").$type<CandleInterval>().notNull(),
    startTime: ms("start_time").notNull(),
    visibleCount: integer("visible_count").notNull(),
    hiddenCount: integer("hidden_count").notNull(),
    answer: text("answer").$type<GameGuess>().notNull(),
    /** Chance of a correct answer from pure guessing, as a fraction. */
    chanceRate: doublePrecision("chance_rate").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
    /** Later answers count as "ran out of time". */
    answerBy: time("answer_by").notNull(),
    answeredAt: time("answered_at"),
    guess: text("guess").$type<GameGuess>(),
    correct: boolean("correct"),
  },
  (t) => [
    index("game_rounds_user_idx").on(t.userId, t.createdAt),
    index("game_rounds_created_idx").on(t.createdAt),
    check("game_rounds_answer_check", sql`${t.answer} in ('up', 'down')`),
  ],
);

export const gameScores = pgTable("game_scores", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  played: integer("played").notNull().default(0),
  correct: integer("correct").notNull().default(0),
  currentStreak: integer("current_streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  /** Sum of chance_rate over the rounds played: what pure guessing would have scored. */
  expectedByChance: doublePrecision("expected_by_chance").notNull().default(0),
});

/* ---------- Market data cache ---------- */

export const candles = pgTable(
  "candles",
  {
    symbol: text("symbol").notNull(),
    interval: text("interval").$type<CandleInterval>().notNull(),
    openTime: ms("open_time").notNull(),
    open: doublePrecision("open").notNull(),
    high: doublePrecision("high").notNull(),
    low: doublePrecision("low").notNull(),
    close: doublePrecision("close").notNull(),
    volume: doublePrecision("volume").notNull(),
  },
  (t) => [primaryKey({ columns: [t.symbol, t.interval, t.openTime] })],
);

/** Which fixed blocks of candles have been fetched, so exchange outages (real gaps) are not refetched forever. */
export const candleChunks = pgTable(
  "candle_chunks",
  {
    symbol: text("symbol").notNull(),
    interval: text("interval").$type<CandleInterval>().notNull(),
    chunkStart: ms("chunk_start").notNull(),
    /** True once every candle in the block had closed when it was fetched. */
    complete: boolean("complete").notNull(),
    fetchedAt: time("fetched_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.symbol, t.interval, t.chunkStart] })],
);

/* ---------- Signal log: append-only, enforced by triggers in the migrations ---------- */

export const signalLog = pgTable(
  "signal_log",
  {
    sequence: integer("sequence").primaryKey(),
    kind: text("kind").$type<"open" | "close">().notNull(),
    signalId: uuid("signal_id").notNull(),
    payload: jsonb("payload").$type<SignalPayload>().notNull(),
    createdAt: time("created_at").notNull(),
    previousHash: text("previous_hash").unique(),
    hash: text("hash").notNull().unique(),
  },
  (t) => [
    /** One "open" and at most one "close" per call. */
    uniqueIndex("signal_log_signal_kind_idx").on(t.signalId, t.kind),
    check("signal_log_kind_check", sql`${t.kind} in ('open', 'close')`),
    check("signal_log_first_check", sql`(${t.sequence} = 1) = (${t.previousHash} is null)`),
  ],
);

/* ---------- Operations ---------- */

export const featureFlags = pgTable("feature_flags", {
  key: text("key").primaryKey(),
  enabled: boolean("enabled").notNull().default(false),
  updatedAt: time("updated_at").notNull().defaultNow(),
});

/** Append-only. Keeps the admin's id, never an email, and has no link that would delete rows. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    /** User id, or "cli". */
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    detail: jsonb("detail").$type<Record<string, string | number | boolean | null>>().notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_log_created_idx").on(t.createdAt)],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    /** Keyed hash of the bucket and the caller, so no raw IP address or email is stored. */
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    expiresAt: time("expires_at").notNull(),
  },
  (t) => [index("rate_limits_expires_idx").on(t.expiresAt)],
);

/* ---------- Plans (no payments) ---------- */

export const plans = pgTable("plans", {
  key: text("key").primaryKey(),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(true),
});

export const entitlements = pgTable(
  "entitlements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    planKey: text("plan_key")
      .notNull()
      .references(() => plans.key),
    source: text("source").$type<"manual" | "provider">().notNull(),
    startsAt: time("starts_at").notNull().defaultNow(),
    /** Null means no end date. */
    endsAt: time("ends_at"),
  },
  (t) => [index("entitlements_user_idx").on(t.userId)],
);
