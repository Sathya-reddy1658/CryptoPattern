import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  CandleInterval,
  JournalMistake,
  LessonAccess,
  LessonStatus,
  Locale,
  PaperFill,
  PaperFillKind,
  PaperOrderType,
  PaperStatus,
  PaperTarget,
  SignalDirection,
  SignalStatus,
  WaitlistName,
} from "@/lib/contracts";
import type { LogKind, LogPayload } from "@/server/signals/hash";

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

/** Levels of the course finished. Kept even if lessons are added to the level later. */
export const levelCompletions = pgTable(
  "level_completions",
  {
    userId: userId(),
    level: integer("level").notNull(),
    completedAt: time("completed_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.level] })],
);

/**
 * Whole PRO lessons, added by `npm run lessons:import`. They are kept out of the public code and out of the pages:
 * only server/lessons/pro.ts reads the body, after checking PRO.
 */
export const proLessons = pgTable(
  "pro_lessons",
  {
    slug: text("slug").notNull(),
    locale: text("locale").$type<Locale>().notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    updatedAt: time("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.slug, t.locale] })],
);

/* ---------- Search and assistant ---------- */

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });

/** Every page cut at its headings. Built by the server itself from the content files, so it can always be made again. */
export const searchPassages = pgTable(
  "search_passages",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    locale: text("locale").$type<Locale>().notNull(),
    /** "pro" passages come from pro_lessons and are only for people with PRO. */
    access: text("access").$type<LessonAccess>().notNull(),
    path: text("path").notNull(),
    title: text("title").notNull(),
    /** Order inside the page. */
    position: integer("position").notNull(),
    heading: text("heading").notNull(),
    body: text("body").notNull(),
    /** Says which version of the content files this was built from. */
    fingerprint: text("fingerprint").notNull(),
    words: tsvector("words")
      .notNull()
      .generatedAlwaysAs(
        sql`setweight(to_tsvector('english', title), 'A') || setweight(to_tsvector('english', heading), 'B') || setweight(to_tsvector('english', body), 'D')`,
      ),
  },
  (t) => [index("search_passages_words_idx").using("gin", t.words), index("search_passages_path_idx").on(t.path)],
);

/** How many questions someone asked today. Never the words. One row per person, reused every day. */
export const assistantUsage = pgTable("assistant_usage", {
  /** Keyed hash of the account id, or of a random browser id for guests. */
  subject: text("subject").primaryKey(),
  /** YYYY-MM-DD in India time. */
  day: text("day").notNull(),
  questions: integer("questions").notNull(),
  /** Times the model was started, including answers that were not counted. */
  runs: integer("runs").notNull(),
});

/** What the assistant cost each day. Nothing about who asked or what. */
export const assistantSpend = pgTable("assistant_spend", {
  /** YYYY-MM-DD in India time. */
  day: text("day").primaryKey(),
  /** Billionths of a US dollar. Holds the most a running call can cost until its real cost is known. */
  nanoDollars: bigint("nano_dollars", { mode: "number" }).notNull().default(0),
  calls: integer("calls").notNull().default(0),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  /** The last thing that went wrong, for the admin panel: a short code, never a message from the model. */
  problem: text("problem"),
  problemAt: time("problem_at"),
});

/* ---------- PRO tools ---------- */

export const journalTrades = pgTable(
  "journal_trades",
  {
    userId: userId(),
    /** Made by the page, so sending a trade twice saves it once. Unique per person only. */
    id: uuid("id").notNull(),
    market: text("market").notNull(),
    direction: text("direction").$type<SignalDirection>().notNull(),
    openedAt: time("opened_at").notNull(),
    closedAt: time("closed_at"),
    entry: text("entry").notNull(),
    exit: text("exit"),
    stop: text("stop"),
    amount: doublePrecision("amount"),
    fees: doublePrecision("fees"),
    setup: text("setup"),
    mistakes: text("mistakes").array().$type<JournalMistake>().notNull().default(sql`'{}'::text[]`),
    note: text("note"),
    signalId: uuid("signal_id"),
    /** Practice with virtual money. Never mixed with real trades in statistics. */
    paper: boolean("paper").notNull().default(false),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    index("journal_trades_opened_idx").on(t.userId, t.openedAt),
    check("journal_trades_closed_check", sql`(${t.closedAt} is null) = (${t.exit} is null)`),
  ],
);

export const alertSettings = pgTable("alert_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  signalEmails: boolean("signal_emails").notNull(),
  locale: text("locale").$type<Locale>().notNull(),
  /** Last time emails were turned on. Nothing older is sent. */
  enabledAt: time("enabled_at"),
});

/** One row per person and signal event, so nobody gets the same email twice. Removed after 30 days. */
export const signalEmails = pgTable(
  "signal_emails",
  {
    userId: userId(),
    /** Entry in signal_log. */
    sequence: integer("sequence").notNull(),
    attempts: integer("attempts").notNull(),
    claimedAt: time("claimed_at").notNull(),
    sentAt: time("sent_at"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.sequence] }), index("signal_emails_claimed_idx").on(t.claimedAt)],
);

export const riskSettings = pgTable("risk_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  accountSize: doublePrecision("account_size").notNull(),
  riskPerTrade: doublePrecision("risk_per_trade").notNull(),
  feesRate: doublePrecision("fees_rate").notNull(),
  leverage: integer("leverage").notNull(),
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

/** Latest known price per coin for the ticker bar. */
export const tickers = pgTable("tickers", {
  symbol: text("symbol").primaryKey(),
  price: doublePrecision("price").notNull(),
  change24h: doublePrecision("change_24h").notNull(),
  fetchedAt: time("fetched_at").notNull(),
});

/* ---------- Signal log: append-only, enforced by triggers in the migrations ---------- */

/** Every event of every signal, in one hash chain. This is the truth: the signals table below is worked out from it. */
export const signalLog = pgTable(
  "signal_log",
  {
    sequence: integer("sequence").primaryKey(),
    kind: text("kind").$type<LogKind>().notNull(),
    signalId: uuid("signal_id").notNull(),
    payload: jsonb("payload").$type<LogPayload>().notNull(),
    createdAt: time("created_at").notNull(),
    previousHash: text("previous_hash").unique(),
    hash: text("hash").notNull().unique(),
  },
  (t) => [
    index("signal_log_signal_idx").on(t.signalId, t.sequence),
    /** The database itself refuses the same event twice, whatever the code does. Only notes may repeat. */
    uniqueIndex("signal_log_signal_kind_idx").on(t.signalId, t.kind).where(sql`${t.kind} <> 'note'`),
    /** A signal can finish only once. */
    uniqueIndex("signal_log_one_end_idx").on(t.signalId).where(
      sql`${t.kind} in ('tp3', 'stopped', 'breakeven', 'trailing_stop', 'closed_early', 'cancelled', 'expired')`,
    ),
    check(
      "signal_log_kind_check",
      sql`${t.kind} in ('created', 'entry', 'tp1', 'tp2', 'tp3', 'stopped', 'breakeven', 'trailing_stop', 'closed_early', 'cancelled', 'expired', 'note')`,
    ),
    check("signal_log_first_check", sql`(${t.sequence} = 1) = (${t.previousHash} is null)`),
  ],
);

/** Where each signal stands now, for filtering, paging and tracking. Can be rebuilt from signal_log. */
export const signals = pgTable(
  "signals",
  {
    id: uuid("id").primaryKey(),
    /** Position of its "created" entry in the log. Gives the order. */
    sequence: integer("sequence").notNull().unique(),
    example: boolean("example").notNull(),
    symbol: text("symbol").notNull(),
    direction: text("direction").$type<SignalDirection>().notNull(),
    status: text("status").$type<SignalStatus>().notNull(),
    /** Price when it was posted: tells whether the market must fall or rise to the entry. */
    referencePrice: text("reference_price"),
    /** Candles up to this moment have been compared with the signal. */
    checkedUntil: time("checked_until").notNull(),
  },
  (t) => [index("signals_status_idx").on(t.status), index("signals_symbol_idx").on(t.symbol)],
);

/** What the owner wrote about a finished signal. Unlike the log, it can be edited. */
export const tradeBreakdowns = pgTable(
  "trade_breakdowns",
  {
    signalId: uuid("signal_id")
      .primaryKey()
      .references(() => signals.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    plan: text("plan").notNull(),
    whatHappened: text("what_happened").notNull(),
    takeaway: text("takeaway").notNull(),
    lessonSlug: text("lesson_slug"),
    publishedAt: time("published_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("trade_breakdowns_published_idx").on(t.publishedAt)],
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

/**
 * What the owner needs to notice an attack: wrong codes, refused requests, blocked scripts. Removed after 365 days.
 * Never an email, code, question or raw address: people and addresses are keyed hashes.
 */
export const securityEvents = pgTable(
  "security_events",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    at: time("at").notNull().defaultNow(),
    kind: text("kind").notNull(),
    account: text("account"),
    address: text("address"),
    detail: jsonb("detail").$type<Record<string, string | number>>().notNull(),
  },
  (t) => [index("security_events_at_idx").on(t.at), index("security_events_kind_idx").on(t.kind, t.at)],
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

/** Small settings the owner changes in the admin panel. */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: integer("value").notNull(),
});

/** Makes sure a repeated job runs on one server at a time and not too often. */
export const jobClaims = pgTable("job_claims", {
  job: text("job").primaryKey(),
  claimedAt: time("claimed_at").notNull(),
  finishedAt: time("finished_at"),
});

export const waitlist = pgTable(
  "waitlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    list: text("list").$type<WaitlistName>().notNull(),
    locale: text("locale").$type<Locale>().notNull(),
    consentVersion: text("consent_version").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("waitlist_email_list_idx").on(t.email, t.list),
    check("waitlist_list_check", sql`${t.list} in ('pro', 'app')`),
  ],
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

/* ---------- Paper trading (virtual money) ---------- */

export const paperAccounts = pgTable("paper_accounts", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  startedAt: time("started_at").notNull(),
  /** A guest account can be brought over once. Stays after a reset. */
  guestImportedAt: time("guest_imported_at"),
});

/** One order and the position it became. Balances are worked out from these rows, so they cannot disagree with them. */
export const paperTrades = pgTable(
  "paper_trades",
  {
    userId: userId(),
    /** Made by the page, so sending an order twice opens one trade. Unique per person only. */
    id: uuid("id").notNull(),
    symbol: text("symbol").notNull(),
    side: text("side").$type<SignalDirection>().notNull(),
    type: text("type").$type<PaperOrderType>().notNull(),
    status: text("status").$type<PaperStatus>().notNull(),
    price: numeric("price"),
    leverage: integer("leverage").notNull(),
    margin: numeric("margin").notNull(),
    startMargin: numeric("start_margin").notNull(),
    trail: boolean("trail").notNull(),
    stop: numeric("stop"),
    firstStop: numeric("first_stop"),
    targets: jsonb("targets").$type<PaperTarget[]>().notNull(),
    qty: numeric("qty").notNull(),
    remaining: numeric("remaining").notNull(),
    entry: numeric("entry"),
    liquidation: numeric("liquidation"),
    realised: numeric("realised").notNull(),
    fees: numeric("fees").notNull(),
    createdAt: time("created_at").notNull(),
    openedAt: time("opened_at"),
    closedAt: time("closed_at"),
    /** Candles up to this moment (Unix milliseconds) have been compared with the trade. */
    checkedUntil: ms("checked_until").notNull(),
    signalId: uuid("signal_id"),
    setup: text("setup"),
    imported: boolean("imported").notNull(),
    /** Goes up with every change. A change worked out from an older version is thrown away. */
    revision: integer("revision").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    index("paper_trades_status_idx").on(t.userId, t.status, t.closedAt),
    check("paper_trades_status_check", sql`${t.status} in ('pending', 'open', 'closed', 'cancelled')`),
    check("paper_trades_money_check", sql`${t.margin} >= 0 and ${t.remaining} >= 0 and ${t.remaining} <= ${t.qty}`),
  ],
);

/** Every entry, part closed, stop, target and liquidation. Rows are added, never changed. */
export const paperFills = pgTable(
  "paper_fills",
  {
    userId: text("user_id").notNull(),
    tradeId: uuid("trade_id").notNull(),
    number: integer("number").notNull(),
    kind: text("kind").$type<PaperFillKind>().notNull(),
    at: time("at").notNull(),
    price: numeric("price").notNull(),
    qty: numeric("qty").notNull(),
    fee: numeric("fee").notNull(),
    pnl: numeric("pnl").notNull(),
    target: integer("target"),
    seenOn: text("seen_on").$type<PaperFill["seenOn"]>().notNull(),
    unclear: boolean("unclear").notNull(),
    actionId: uuid("action_id"),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.tradeId, t.number] }),
    foreignKey({ columns: [t.userId, t.tradeId], foreignColumns: [paperTrades.userId, paperTrades.id] }).onDelete("cascade"),
    /** The database itself refuses a second entry, the same target twice, or the same tap twice. */
    uniqueIndex("paper_fills_entry_idx").on(t.userId, t.tradeId).where(sql`${t.kind} = 'entry'`),
    uniqueIndex("paper_fills_target_idx").on(t.userId, t.tradeId, t.target).where(sql`${t.target} is not null`),
    uniqueIndex("paper_fills_action_idx").on(t.userId, t.tradeId, t.actionId).where(sql`${t.actionId} is not null`),
  ],
);
