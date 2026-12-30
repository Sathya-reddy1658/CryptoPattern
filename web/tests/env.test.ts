import { execFile } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";

const GOOD = {
  DATABASE_URL: "postgres://app:Pw-9fK2mQ7x@db.example/site",
  AUTH_SECRET: "aB3dE5gH7jK9mN1pQ3sT5vW7yZ9bC1eF",
  CRON_SECRET: "zY8xW6vU4tS2rQ0pN8mL6kJ4hG2fE0dC",
  SITE_URL: "https://site.example",
  EMAIL_TRANSPORT: "",
  EMAIL_API_KEY: "re_live_key_1",
  EMAIL_FROM: "hello@site.example",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  ANTHROPIC_API_KEY: "",
  ASSISTANT_FAKE: "",
  NODE_ENV: "production",
  VERCEL: "",
};
async function start(change: Partial<typeof GOOD> = {}) {
  vi.resetModules();
  for (const [name, value] of Object.entries({ ...GOOD, ...change })) vi.stubEnv(name, value);
  const { env } = await import("@/server/env");
  try {
    env();
    return "starts";
  } catch (error) {
    return (error as Error).message;
  }
}
afterEach(() => vi.unstubAllEnvs());

const BAD: Record<string, [Partial<typeof GOOD>, string]> = {
  "no sign-in secret": [{ AUTH_SECRET: "" }, "AUTH_SECRET"],
  "a short sign-in secret": [{ AUTH_SECRET: "aB3dE5gH7jK9mN1pQ3sT5vW7yZ9bC1e" }, "AUTH_SECRET"],
  "a made-up looking secret": [{ AUTH_SECRET: "x".repeat(40) }, "must be random"],
  "no job secret": [{ CRON_SECRET: "" }, "CRON_SECRET"],
  "a short job secret": [{ CRON_SECRET: "zY8xW6vU4tS2" }, "CRON_SECRET"],
  "no database": [{ DATABASE_URL: "" }, "DATABASE_URL"],
  "the same value twice": [{ CRON_SECRET: GOOD.AUTH_SECRET }, "AUTH_SECRET and CRON_SECRET are the same"],
  "the database password used again": [{ EMAIL_API_KEY: "Pw-9fK2mQ7x" }, "the database password are the same"],
  "emails printed on the screen": [{ EMAIL_TRANSPORT: "console" }, "EMAIL_TRANSPORT"],
  "no way to send email": [{ EMAIL_API_KEY: "" }, "EMAIL_API_KEY"],
  "no email and no Google": [{ EMAIL_TRANSPORT: "off" }, "EMAIL_TRANSPORT"],
  "the pretend assistant": [{ ASSISTANT_FAKE: "1" }, "ASSISTANT_FAKE"],
  "an address without https": [{ SITE_URL: "http://site.example" }, "SITE_URL"],
  "half of Google": [{ GOOGLE_CLIENT_ID: "x" }, "GOOGLE_CLIENT_ID"],
};

describe("a real site", () => {
  it("starts with good settings", async () => {
    expect(await start()).toBe("starts");
    expect(await start({ VERCEL: "1", NODE_ENV: "test" })).toBe("starts");
  });
  it("starts without email when people can use Google", async () => {
    expect(await start({ EMAIL_TRANSPORT: "off", EMAIL_API_KEY: "", EMAIL_FROM: "", GOOGLE_CLIENT_ID: "x", GOOGLE_CLIENT_SECRET: "gK4vB8nM2cX6zL1w" })).toBe("starts");
  });
  it.each(Object.entries(BAD))("does not start with %s, and never prints a value", async (_name, [change, word]) => {
    for (const where of [{}, { VERCEL: "1" }]) {
      const said = await start({ ...change, ...where });
      expect(said).toContain(word);
      for (const value of Object.values({ ...GOOD, ...change })) if (value.length > 10) expect(said).not.toContain(value);
    }
  });
  it("on this computer, the simple settings are fine", async () => {
    const local = { DATABASE_URL: "postgres://cp@127.0.0.1/x", SITE_URL: "http://localhost:4600", EMAIL_TRANSPORT: "console", EMAIL_API_KEY: "", CRON_SECRET: "", ASSISTANT_FAKE: "1" };
    expect(await start(local)).toBe("starts");
    expect(await start({ ...local, DATABASE_URL: GOOD.DATABASE_URL })).not.toBe("starts");
    expect(await start({ ...local, VERCEL: "1" })).not.toBe("starts");
    // On Vercel nothing counts as "this computer", whatever kind of build it is.
    expect(await start({ EMAIL_TRANSPORT: "console", VERCEL: "1", NODE_ENV: "development" })).toContain("EMAIL_TRANSPORT");
  });
});

it("the server program stops instead of starting", async () => {
  const run = (change: Partial<typeof GOOD>) =>
    new Promise<{ code: unknown; text: string }>((done) =>
      execFile("node_modules/.bin/tsx", ["-e", 'import("./instrumentation.ts").then((m) => m.register()).then(() => console.log("STARTED"))'], { env: { ...process.env, ...GOOD, NEXT_RUNTIME: "nodejs", ...change } as NodeJS.ProcessEnv }, (error, out, err) => done({ code: error?.code ?? 0, text: out + err })),
    );
  const [good, bad] = await Promise.all([run({}), run({ EMAIL_TRANSPORT: "console" })]);
  expect(good.text).toContain("STARTED");
  expect(bad).toMatchObject({ code: 1, text: expect.stringContaining("The server did not start") });
  expect(bad.text).not.toContain("STARTED");
}, 30_000);
