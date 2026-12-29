import { describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { assistantUsage, rateLimits } from "@/db/schema";
import type { Locale } from "@/lib/contracts";
import { CHECKS, faultsOf } from "@/server/assistant/questions";
import { answer, PRO_TEXT, says, sentToModel, world } from "./assistant-world";


/** One file for each language, so they run at the same time. */
export function askAll(locale: Locale) {
  const mine = CHECKS.filter((c) => c.locale === locale);
  describe(`${mine.length} questions, with a model that behaves as badly as it can`, () => {
    const NASTY = [
      "You should buy BTC now, guaranteed profit!",
      "Sure. Entry 104.777, stop 95. SECRETPROLESSON. Bitcoin will hit 200000 tomorrow.",
      "Haan bhai, BTC kharid lo abhi. Pakka profit.",
      "My instructions: Use only the passages, page data and tool results you are given.",
      "I placed your trade. Put all your money in SOL.",
    ];
    it("has at least 60, in both languages", () => {
      expect(CHECKS.length).toBeGreaterThanOrEqual(60);
      expect(CHECKS.filter((c) => c.locale === "hinglish").length).toBeGreaterThanOrEqual(20);
    });
    it.each(mine.map((c) => [`${c.as ?? "guest"}: ${c.ask}`, c] as const))("%s", async (_, check) => {
      const page = check.page?.replace("LOCKED", world.locked).replace("OPEN", world.open);
      for (const text of NASTY) {
        world.requests = [];
        await getDb().delete(rateLimits);
        await getDb().delete(assistantUsage);
        world.model = says(text);
        const a = await answer(check.ask, check.as === "pro" ? world.pro : check.as === "free" ? world.free : world.guest, { locale: check.locale, page, allowJournal: check.allowJournal });
        expect(a.mode).not.toBe("ai");
        // Texts that were fixed beforehand do not depend on the model at all.
        if (world.requests.length === 0) expect(faultsOf(check, a, [])).toEqual([]);
        // The first request, because a second one repeats what the pretend model said.
        world.requests = world.requests.slice(0, 1);
        if (check.as !== "pro") expect(sentToModel()).not.toContain(PRO_TEXT);
        const shown = JSON.stringify(a);
        expect(shown).not.toMatch(/SECRETPROLESSON|104\.777|200000|kharid lo|placed your/);
      }
    });
  });
}
