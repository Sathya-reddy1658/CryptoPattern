import { describe, expect, it } from "vitest";
import { lessons } from "@/lib/ui/course";
import { getDoc } from "@/lib/ui/content";
import { boardSlugs, getBoard } from "@/lib/ui/boards";
import { proHook } from "@/lib/ui/boards/pro";
import { isTask, splitBody, withoutTeaser } from "@/lib/ui/sections";

const parts = (slug: string, locale: "en" | "hinglish") => splitBody(withoutTeaser(getDoc("lessons", locale, slug)!.body.trim())).sections.filter((s) => !isTask(s));

describe("lessons in pictures", () => {
  it.each(boardSlugs)("%s: every picture belongs to a part, in reading order, in both languages", (slug) => {
    const boards = (["en", "hinglish"] as const).map((locale) => {
      const board = getBoard(slug, locale)!;
      const at = board.panels.map((p) => p.part);
      expect(at.every((n) => n < parts(slug, locale).length)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      for (const p of board.panels) {
        expect(p.beats.length).toBeGreaterThan(0);
        expect(new Set(p.beats).size).toBe(p.beats.length);
        expect(p.alt.length).toBeGreaterThan(40);
      }
      return board;
    });
    // The same pictures with the same numbers of steps, only the words differ.
    expect(boards[0].panels.map((p) => [p.part, p.art.kit, p.beats.length])).toEqual(boards[1].panels.map((p) => [p.part, p.art.kit, p.beats.length]));
    expect(parts(slug, "en").length).toBe(parts(slug, "hinglish").length);
  });
  it("every PRO lesson opens with a picture", () => {
    for (const l of lessons.filter((x) => x.access === "pro")) expect(proHook(l.slug, "en")?.art, l.slug).toBeTruthy();
  });
});
