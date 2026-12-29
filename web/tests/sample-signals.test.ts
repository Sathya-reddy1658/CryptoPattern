import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createSignal, readLog } from "@/server/signals/log";
import { LONG } from "./market";
import { createTestDatabase } from "./setup";

createTestDatabase();

/** Runs the real command. The unreachable database addresses prove it refuses before connecting. */
const run = (env: Record<string, string>, ...args: string[]) =>
  new Promise<{ failed: boolean; text: string }>((done) =>
    execFile("node_modules/.bin/tsx", ["server/cli/sample-signals.ts", ...args], { env: { ...process.env, ...env } }, (error, out, err) =>
      done({ failed: error !== null, text: out + err }),
    ),
  );
const expiresAt = new Date(Date.now() + 86_400_000).toISOString();

describe("the sample data command", () => {
  it("refuses anywhere but on this computer", async () => {
    const attempts = await Promise.all([
      run({ DATABASE_URL: "postgres://u:p@ep-live.neon.tech/db" }),
      run({ DATABASE_URL: "postgres://u:p@localhost.evil.test/db" }, "--clear"),
      run({ SITE_URL: "https://example.com" }),
      run({ VERCEL: "1", EMAIL_TRANSPORT: "resend" }),
    ]);
    for (const { failed, text } of attempts) {
      expect(failed).toBe(true);
      expect(text).toMatch(/Refused|not safe on a real site/);
    }
  }, 30_000);

  it("clears examples, but never touches a log that holds a real signal", async () => {
    await createSignal("test", randomUUID(), { ...LONG, expiresAt, example: true });
    expect(await run({}, "--clear")).toMatchObject({ failed: false });
    expect(await readLog()).toEqual([]);

    await createSignal("test", randomUUID(), { ...LONG, expiresAt, example: true });
    await createSignal("test", randomUUID(), { ...LONG, expiresAt });
    const { failed, text } = await run({}, "--clear");
    expect([failed, text.includes("1 real signals")]).toEqual([true, true]);
    expect(await readLog()).toHaveLength(2);
  }, 30_000);
});
