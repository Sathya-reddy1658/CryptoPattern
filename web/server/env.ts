import { z } from "zod";

/** Empty values in .env files count as missing. */
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
  SITE_URL: z.url().transform((url) => new URL(url).origin),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  EMAIL_API_KEY: optional,
  EMAIL_FROM: optional,
  /** "off": the site sends no email, so people sign in with Google only. */
  EMAIL_TRANSPORT: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["resend", "console", "off"]).default("resend")),
  CRON_SECRET: optional,
  /** The assistant's key at Anthropic. Without it the assistant only searches the lessons. */
  ANTHROPIC_API_KEY: optional,
  ASSISTANT_MODEL: z.preprocess((v) => (v === "" ? undefined : v), z.string().default("claude-haiku-5-5")),
  /** After this much in one day (India time) the assistant only searches until midnight. */
  ASSISTANT_DAILY_USD: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().min(0).max(100).default(0.5)),
  /** "1" answers without any model, for building pages on your own computer. */
  ASSISTANT_FAKE: optional,
  MARKET_DATA_BASE_URL: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.url().default("https://data-api.binance.vision"),
  ),
});

export type Env = z.infer<typeof schema>;

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

/** True only on someone's own computer: not on Vercel, and both the site and the database are on this machine. */
export function onThisComputer({ DATABASE_URL, SITE_URL }: Pick<Env, "DATABASE_URL" | "SITE_URL">): boolean {
  if (process.env.VERCEL) return false;
  return [DATABASE_URL, SITE_URL].every((url) => URL.canParse(url) && LOCAL_HOSTS.includes(new URL(url).hostname));
}

/** What must not be so on a real site. Names only: these words end up in logs. */
function unsafe(e: Env): string[] {
  const secrets = Object.entries({
    AUTH_SECRET: e.AUTH_SECRET,
    CRON_SECRET: e.CRON_SECRET,
    GOOGLE_CLIENT_SECRET: e.GOOGLE_CLIENT_SECRET,
    EMAIL_API_KEY: e.EMAIL_API_KEY,
    ANTHROPIC_API_KEY: e.ANTHROPIC_API_KEY,
    "the database password": URL.canParse(e.DATABASE_URL) ? decodeURIComponent(new URL(e.DATABASE_URL).password) : undefined,
  }).filter(([, value]) => value);
  const same = secrets.flatMap(([a, value], i) => secrets.slice(i + 1).filter(([, other]) => other === value).map(([b]) => `${a} and ${b} are the same`));
  return [
    ...same,
    (e.CRON_SECRET ?? "").length < 32 && "CRON_SECRET: must be at least 32 characters",
    [e.AUTH_SECRET, e.CRON_SECRET ?? ""].some((s) => s && new Set(s).size < 10) && "AUTH_SECRET and CRON_SECRET: must be random",
    !e.SITE_URL.startsWith("https://") && "SITE_URL: must start with https://",
    // Printing sign-in codes to a public host's logs would let anyone with log access sign in.
    e.EMAIL_TRANSPORT === "console" && "EMAIL_TRANSPORT: console is for local use only",
    e.EMAIL_TRANSPORT === "resend" && !(e.EMAIL_API_KEY && e.EMAIL_FROM) && "EMAIL_API_KEY and EMAIL_FROM: needed, or nobody can sign in",
    e.EMAIL_TRANSPORT === "off" && !(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET) && "EMAIL_TRANSPORT: off needs Google sign-in, or nobody can sign in",
    Boolean(e.GOOGLE_CLIENT_ID) !== Boolean(e.GOOGLE_CLIENT_SECRET) && "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET: set both or none",
    e.ASSISTANT_FAKE && "ASSISTANT_FAKE: is for local use only",
  ].filter((p) => typeof p === "string");
}

let cached: Env | undefined;

/** Read on first use, not at import, so the site builds without secrets. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Environment variables are not set correctly. ${problems}`);
  }
  if (process.env.VERCEL || (process.env.NODE_ENV === "production" && !onThisComputer(parsed.data))) {
    const problems = unsafe(parsed.data);
    if (problems.length > 0) throw new Error(`This is not safe on a real site. ${problems.join("; ")}`);
  }
  return (cached = parsed.data);
}
