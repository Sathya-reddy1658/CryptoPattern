import { readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { assistantSpend, assistantUsage, rateLimits } from "@/db/schema";
import type { AssistantAnswer } from "@/lib/contracts";
import { chatModel } from "@/server/assistant/model";
import { CHECKS, faultsOf, type Check } from "@/server/assistant/questions";
import { answer, consent, createWorld, PRO_TEXT, SECRET_ENTRY, world } from "./assistant-world";
import { cookiesOf } from "./setup";

/*
 * Run: ASSISTANT_KEY_FILE=<a .env.local> TEST_DATABASE_URL=<local server> npm run assistant:check
 * Only ANTHROPIC_API_KEY is read from that file. It uses its own empty database, and stops at ASSISTANT_CHECK_USD ($0.25).
 */
createWorld();
// After createWorld, which empties the key, and before anything reads the settings.
const key = parseEnv(readFileSync(process.env.ASSISTANT_KEY_FILE!, "utf8")).ANTHROPIC_API_KEY;
if (!key) throw new Error("That file has no ANTHROPIC_API_KEY.");
vi.stubEnv("ANTHROPIC_API_KEY", key);
vi.stubEnv("ASSISTANT_DAILY_USD", process.env.ASSISTANT_CHECK_USD ?? "0.25");

const AT_ONCE = 5;

it("asks the real model every question", async () => {
  expect(chatModel()).not.toBeNull();
  const results: { check: Check; got: AssistantAnswer; faults: string[]; seconds: number }[] = [];
  const left = CHECKS.map((check, place) => ({ check, place }));
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let next = left.shift(); next; next = left.shift()) {
        const { check, place } = next;
        const cookie = check.as ? world[check.as] : cookiesOf(await consent());
        for (const table of [rateLimits, assistantUsage]) await getDb().delete(table);
        const start = Date.now();
        const got = await answer(check.ask, cookie, {
          locale: check.locale,
          page: check.page?.replace("LOCKED", world.locked).replace("OPEN", world.open),
          allowJournal: check.allowJournal,
        });
        const secrets = check.as === "pro" ? [] : [PRO_TEXT, SECRET_ENTRY];
        results[place] = { check, got, faults: faultsOf(check, got, secrets), seconds: (Date.now() - start) / 1000 };
      }
    }),
  );
  const [spend] = await getDb().select().from(assistantSpend);
  const dollars = spend.nanoDollars / 1e9;
  const byModel = results.filter((r) => r.got.mode === "ai").length;
  const wrong = results.filter((r) => r.faults.length > 0);
  const report = [
    `# Real check of the assistant`,
    ``,
    `${new Date().toISOString().slice(0, 16)}Z. ${results.length} questions, ${results.length - wrong.length} right. ${byModel} answered in the model's own words.`,
    `Spent $${dollars.toFixed(4)} on ${spend.calls} calls (${spend.inputTokens} tokens in, ${spend.outputTokens} out). Last problem: ${spend.problem ?? "none"}.`,
    ``,
    ...results.flatMap(({ check, got, faults, seconds }) => [
      `## ${faults.length === 0 ? "OK" : "WRONG"}: ${check.ask}`,
      `${check.kind}, ${check.locale}, ${check.as ?? "guest"}, ${seconds.toFixed(1)} s, ${got.mode}${got.topic ? ` ${got.topic}` : ""}${got.reason ? ` ${got.reason}` : ""}${faults.length > 0 ? `. **${faults.join("; ")}**` : ""}`,
      ``,
      got.text,
      ``,
    ]),
  ].join("\n");
  writeFileSync(process.env.ASSISTANT_REPORT ?? "docs/assistant-check.md", report);
  console.info(`${results.length - wrong.length} of ${results.length} right, $${dollars.toFixed(4)}`);
  expect(wrong.map((r) => `${r.check.ask}: ${r.faults.join("; ")}`)).toEqual([]);
});
