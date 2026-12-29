import { randomBytes } from "node:crypto";
import { createOTP } from "@better-auth/utils/otp";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { afterAll, beforeAll, vi } from "vitest";
import { closeDb, getDb } from "@/db/client";

export const SITE = "http://localhost:3100";

/** Gives a test file its own new database, built from the real migrations, and removes it afterwards. */
export function createTestDatabase() {
  const server = process.env.TEST_DATABASE_URL;
  if (!server) throw new Error("Set TEST_DATABASE_URL to a Postgres server where databases may be created.");
  const name = `cp_test_${randomBytes(6).toString("hex")}`;
  const url = new URL(server);
  url.pathname = `/${name}`;

  const admin = async (statement: string) => {
    const client = new Client({ connectionString: server });
    await client.connect();
    await client.query(statement);
    await client.end();
  };

  vi.stubEnv("DATABASE_URL", url.toString());
  vi.stubEnv("AUTH_SECRET", "test-secret-test-secret-test-secret-1234");
  vi.stubEnv("SITE_URL", SITE);
  vi.stubEnv("EMAIL_TRANSPORT", "console");
  // Tests never call the real model, even if this computer has a key.
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("ASSISTANT_FAKE", "");
  vi.stubEnv("CRON_SECRET", "test-cron-secret-test-cron-secret");

  beforeAll(async () => {
    await admin(`create database ${name}`);
    const client = new Client({ connectionString: url.toString() });
    await client.connect();
    await migrate(drizzle({ client }), { migrationsFolder: "db/migrations" });
    await client.end();
  });
  afterAll(async () => {
    await closeDb();
    await admin(`drop database if exists ${name} with (force)`);
  });
}

/** Security alerts to the admins. Kept apart, so they do not mix with the emails a test is about. */
export const alertEmails: string[] = [];

/** Collects emails instead of printing them. */
export function captureEmails() {
  const emails: string[] = [];
  vi.spyOn(console, "log").mockImplementation((text: unknown) => void (String(text).includes("/admin/security") ? alertEmails : emails).push(String(text)));
  return emails;
}

export const get = (path: string, cookie = "") => new Request(SITE + path, { headers: { cookie } });

export const post = (path: string, body: unknown, cookie = "", origin = SITE) =>
  new Request(SITE + path, {
    method: "POST",
    headers: { "content-type": "application/json", origin, cookie },
    body: JSON.stringify(body),
  });

export const send = (method: "PUT" | "DELETE", path: string, body: unknown, cookie = "", origin = SITE) =>
  new Request(SITE + path, {
    method,
    headers: { "content-type": "application/json", origin, cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export const postForm = (path: string, body: Record<string, string>, cookie = "", origin = SITE) =>
  new Request(SITE + path, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", origin, cookie },
    body: new URLSearchParams(body).toString(),
  });

export const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");

export async function requestCode(emails: string[], email: string): Promise<string> {
  const { POST } = await import("@/app/api/auth/email/send-code/route");
  const response = await POST(post("/api/auth/email/send-code", { email }));
  if (response.status !== 200) throw new Error(`send-code answered ${response.status}`);
  return /sign-in code is (\d{6})/.exec(emails.findLast((e) => e.startsWith(`[email to ${email.trim().toLowerCase()}]`)) ?? "")![1];
}

/** Goes through the real sign-in and returns the session cookie. */
export async function signIn(emails: string[], email: string): Promise<string> {
  const { POST } = await import("@/app/api/auth/email/sign-in/route");
  const code = await requestCode(emails, email);
  const response = await POST(
    post("/api/auth/email/sign-in", { email, code, ageConfirmed: true, privacyAccepted: true }),
  );
  if (response.status !== 200) throw new Error(`sign-in answered ${response.status}: ${await response.text()}`);
  return cookiesOf(response);
}

/** A signed-in admin who has finished two-step login. */
export async function signInAdmin(emails: string[], email = "owner@example.com") {
  const { eq } = await import("drizzle-orm");
  const { users } = await import("@/db/schema");
  const { getUser } = await import("@/server/session");
  const { setupKey, verifyMfa } = await import("@/server/admin/mfa");
  const cookie = await signIn(emails, email);
  await getDb().update(users).set({ role: "admin" }).where(eq(users.email, email));
  const user = (await getUser(new Headers({ cookie })))!;
  const { key } = await setupKey(user);
  const { recoveryCodes } = await verifyMfa(user, await totp(key));
  return { cookie, user, key, recoveryCodes: recoveryCodes! };
}

/** What an authenticator app would show, `stepsAhead` × 30 seconds from now. */
export async function totp(base32Key: string, stepsAhead = 0): Promise<string> {
  const bits = [...base32Key.replace(/=+$/, "")]
    .map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0"))
    .join("");
  const bytes = Uint8Array.from(bits.match(/.{8}/g)!, (b) => parseInt(b, 2));
  return createOTP(bytes).hotp(Math.floor(Date.now() / 30_000) + stepsAhead);
}
