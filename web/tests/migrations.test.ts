import { cpSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { afterEach, describe, expect, it } from "vitest";

const server = process.env.TEST_DATABASE_URL!;
const FOLDER = "db/migrations";
const V1 = readdirSync(FOLDER).sort().slice(0, 2);

const cleanUps: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  for (const cleanUp of cleanUps.splice(0).reverse()) await cleanUp();
});

/** A database as version 1 left it, with an account and data in every table that version 2 touches. */
async function versionOne() {
  const name = `cp_test_${randomBytes(6).toString("hex")}`;
  const admin = new Client({ connectionString: server });
  await admin.connect();
  await admin.query(`create database ${name}`);
  const url = new URL(server);
  url.pathname = `/${name}`;
  const client = new Client({ connectionString: url.toString() });
  await client.connect();
  cleanUps.push(() => admin.end(), () => admin.query(`drop database ${name} with (force)`), () => client.end());

  const folder = mkdtempSync(path.join(tmpdir(), "cp-v1-"));
  for (const m of V1) cpSync(path.join(FOLDER, m), path.join(folder, m), { recursive: true });
  await migrate(drizzle({ client }), { migrationsFolder: folder });
  await client.query(`
    insert into users (id, name, email) values ('u1', '', 'owner@example.com');
    insert into lesson_progress (user_id, lesson_slug, locale, status) values ('u1', 'candles', 'en', 'completed');
    insert into candles values ('BTCUSDT', '1d', 0, 1, 1, 1, 1, 1);
    insert into quiz_results (user_id, quiz_id, outcome, answers) values ('u1', 'level', 'x', '{}');
    insert into feature_flags (key, enabled) values ('public_signals', false) on conflict do nothing;
  `);
  return client;
}
const tables = async (client: Client) =>
  (await client.query("select tablename from pg_tables where schemaname = 'public'")).rows.map((r) => r.tablename as string);
const upgrade = (client: Client) => migrate(drizzle({ client }), { migrationsFolder: FOLDER });
const rows = async (client: Client, query: string) => (await client.query(query)).rows;

describe("upgrading a version 1 database", () => {
  it("removes the quiz and game tables and keeps everything else", async () => {
    const client = await versionOne();
    const old = ["quiz_results", "game_rounds", "game_scores"];
    expect(await tables(client)).toEqual(expect.arrayContaining(old));
    await upgrade(client);
    const now = await tables(client);
    expect(now.filter((t) => old.includes(t) || /quiz|game/.test(t))).toEqual([]);
    expect(now).toEqual(expect.arrayContaining(["signals", "tickers", "settings", "waitlist", "job_claims", "journal_trades", "pro_lessons"]));
    expect(await rows(client, "select email from users")).toEqual([{ email: "owner@example.com" }]);
    expect(await rows(client, "select lesson_slug from lesson_progress")).toHaveLength(1);
    expect(await rows(client, "select 1 from candles")).toHaveLength(1);
    expect(await rows(client, "select key from plans order by 1")).toEqual([{ key: "free" }, { key: "pro" }]);
    // Nobody had set the switch, so it now follows the default for each place.
    expect(await rows(client, "select * from feature_flags")).toEqual([]);
    await upgrade(client);
  });

  it("keeps the switch if the owner had set it", async () => {
    const client = await versionOne();
    await client.query(`insert into audit_log (actor, action, detail) values ('a', 'flag.set', '{"key": "public_signals"}')`);
    await upgrade(client);
    expect(await rows(client, "select key, enabled from feature_flags")).toEqual([{ key: "public_signals", enabled: false }]);
  });

  it("stops, changing nothing in the log, if it already has version 1 entries", async () => {
    const client = await versionOne();
    await client.query(`insert into signal_log (sequence, kind, signal_id, payload, created_at, hash)
      values (1, 'open', gen_random_uuid(), '{}', now(), 'x')`);
    await expect(upgrade(client)).rejects.toThrow();
    expect(await rows(client, "select kind from signal_log")).toEqual([{ kind: "open" }]);
    expect(await tables(client)).not.toContain("signals");
  });
});
