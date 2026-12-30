import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Hub } from "@/components/academy/hub";
import { hubWords, lensWords } from "@/components/academy/words";
import { courseCards } from "@/lib/ui/course";

/** The page as sent to the browser, cut where each level begins. */
function levelsOf(locale: "en" | "hinglish") {
  const html = renderToStaticMarkup(
    createElement(Hub, { levels: courseCards(locale), words: hubWords(locale), lens: lensWords(locale), note: { text: "note", href: "/pro", label: "PRO" } } as Omit<Parameters<typeof Hub>[0], "children"> as Parameters<typeof Hub>[0]),
  );
  return html.split(/(?=<(?:section|details)[^>]*id="level-\d")/).slice(1);
}

describe("the Academy main page", () => {
  it.each(["en", "hinglish"] as const)("%s: every one of the eight levels holds its own picture and no other", (locale) => {
    const parts = levelsOf(locale);
    const { sees } = hubWords(locale);
    expect(parts).toHaveLength(8);
    expect(sees).toHaveLength(8);
    const plain = (s: string) => s.replace(/<[^>]+>/g, "").replaceAll("&#x27;", "'");
    parts.forEach((html, i) => {
      expect(html).toContain(`id="level-${i + 1}"`);
      expect(html).toMatch(/class="(first|step)-lens"/);
      // The line under the picture tells which level it belongs to: the right one is there, the seven others are not.
      expect(sees.filter((line) => plain(html).includes(line))).toEqual([sees[i]]);
    });
  });
});
