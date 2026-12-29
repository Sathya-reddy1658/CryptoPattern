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
  EMAIL_TRANSPORT: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["resend", "console"]).default("resend")),
  CRON_SECRET: optional,
  /** The assistant's key at Anthropic. Without it the assistant only searches the lessons. */
  ANTHROPIC_API_KEY: optional,
  ASSISTANT_MODEL: z.preprocess((v) => (v === "" ? undefined : v), z.string().default("claude-haiku-5-5")),
  /** After this much in one day (India time) the assistant only searches until midnight. */
  ASSISTANT_DAILY_USD: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().min(0).max(100).default(0.5)),
  /** "1" answers without any model, for building pages on your own computer. Ignored on the live site. */
  ASSISTANT_FAKE: optional,
  MARKET_DATA_BASE_URL: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.url().default("https://data-api.binance.vision"),
  ),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Read on first use, not at import, so the site builds without secrets. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Environment variables are not set correctly. ${problems}`);
  }
  // Printing sign-in codes to a public host's logs would let anyone with log access sign in.
  if (parsed.data.EMAIL_TRANSPORT === "console" && process.env.VERCEL)
    throw new Error("EMAIL_TRANSPORT=console is for local use only");
  return (cached = parsed.data);
}
