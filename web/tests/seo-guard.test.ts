import { describe, expect, it } from "vitest";
import searchMap from "@/lib/seo/search-map.json";
import { compare, snapshot } from "../scripts/seo/compare.mjs";
import { readOutline, readPage } from "../scripts/seo/html.mjs";
import { checkMap, contentTitles } from "../scripts/seo/map.mjs";

const LESSON = "/academy/reading-candles";
const page = (main: string, extra = "") =>
  `<!DOCTYPE html><html lang="en-IN"><head><title>Candles</title><meta name="description" content="About candles"><script type="application/ld+json">{"@type":"Article"}</script></head><body><a href="/tools">Tools</a><main>${main}</main>${extra}</body></html>`;
const TEXT = `<h1>Read a candle</h1><p>A candle shows four prices of one period of time.</p><h2 id="body">The body</h2><p>The body runs from the <a href="/academy/glossary/entry">open</a> to<br>the close of the period.</p><p><a href="/academy/volume">Volume</a></p><div role="img" aria-label="A green candle"></div>`;

type Seen = { plain: Record<string, unknown>; loaded: Record<string, unknown> };
const look = (plain = {}, loaded = {}): Seen => ({ plain: { words: 50, hidden: [], h1Seen: true, h1Top: 100, textTop: 200, ...plain }, loaded: { scriptKb: 300, overflow: false, errors: [], ...loaded } });
function shot(html: string | null, seen: Seen | null = look()) {
  const pages = new Map(html ? [[LESSON, { status: 200, html, ...readPage(html) }]] : []);
  return snapshot({ pages, redirects: new Map() }, { indexable: [LESSON], problems: [], typicalKb: 1 }, seen ? { [LESSON]: seen } : {}, {});
}
const kinds = (html: string | null, seen?: Seen) => compare(shot(page(TEXT)), shot(html, seen)).filter((f) => f.weight > 1).map((f) => f.kind);

describe("the guard", () => {
  it("finds nothing when only the design around the same words changed", () => {
    expect(kinds(page(TEXT))).toEqual([]);
    expect(kinds(page(TEXT.replaceAll("<p>", '<div class="x"><span>').replaceAll("</p>", "</span></div>").replace("to<br>the", "to <b>the</b>")))).toEqual([]);
  });
  it.each([
    ["a lost sentence", TEXT.replace("A candle shows four prices of one period of time.", "Short."), "lesson text missing"],
    ["no main heading", TEXT.replace(/h1>/g, "p>"), "main heading"],
    ["two main headings", `${TEXT}<h1>Again</h1>`, "main heading"],
    ["a lost heading", TEXT.replace("<h2 id=\"body\">The body</h2>", ""), "headings gone"],
    ["a lost anchor", TEXT.replace('id="body"', ""), "heading ids changed"],
    ["a lost link", TEXT.replace('<a href="/academy/volume">Volume</a>', "Volume"), "fewer internal links"],
    ["a picture without words", `${TEXT}<img src="/a.png">`, "picture without words"],
    ["a drawing without words", `${TEXT}<canvas></canvas>`, "picture without words"],
    ["a lost description of a picture", TEXT.replace('role="img" aria-label="A green candle"', ""), "fewer described pictures"],
  ])("catches %s", (_, main, kind) => expect(kinds(page(main))).toContain(kind));
  it("catches text that waits for a script, lost data, a lost address and a lost menu link", () => {
    expect(kinds(page(TEXT, `<div hidden id="S:0"><p>${"late words ".repeat(20)}</p></div>`))).toContain("text needs JavaScript");
    expect(kinds(page(TEXT).replace("Article", "WebPage"))).toContain("structured data");
    expect(kinds(null)).toContain("address changed");
    expect(kinds(page(TEXT).replace('<a href="/tools">Tools</a>', ""))).toContain("gone from menu or footer");
  });
  it.each([
    ["an invisible heading", look({ h1Seen: false }), "main heading invisible without JavaScript"],
    ["invisible text", look({ hidden: ["one two three four five six seven eight nine ten eleven twelve thirteen"] }), "text invisible without JavaScript"],
    ["text pushed down", look({ textTop: 1500 }), "first sentence is further down"],
    ["more scripts", look({}, { scriptKb: 500 }), "more JavaScript"],
    ["a script error", look({}, { errors: ["TypeError"] }), "script error"],
  ])("catches %s in the browser", (_, seen, kind) => expect(kinds(page(TEXT), seen)).toContain(kind));
  it("knows how many late words are normal on this site", () => {
    const late = (n: number) => page(TEXT, `<div hidden id="S:0"><p>${"word ".repeat(n)}</p></div>`);
    const [a, b, c] = [shot(late(30)), shot(page(TEXT)), shot(late(30))];
    const site = { ...a, pages: { "/one": a.pages[LESSON], "/two": a.pages[LESSON], [LESSON]: b.pages[LESSON] } };
    const now = (n: number) => ({ ...c, pages: { ...site.pages, [LESSON]: shot(late(n)).pages[LESSON] } });
    expect(compare(site, now(30))).toEqual([]);
    expect(compare(site, now(60)).map((f) => f.kind)).toContain("text needs JavaScript");
  });
  it("tells a lost sentence of the lesson from a lost label of the design", () => {
    const [before, after] = [shot(page(`${TEXT}<p>Clean model, not real prices</p>`)), shot(page(TEXT))];
    const found = (file: string) => compare(before, after, { [LESSON]: file }).map((f) => f.kind);
    expect(found("The body runs from the open")).toEqual(["other words gone"]);
    expect(found("**Clean** model, not real prices")).toEqual(["lesson text missing"]);
  });
  it("tells text that is never shown on a phone from text that waits for a script", () => {
    const line = "one two three four five six seven eight nine ten eleven twelve thirteen";
    expect(kinds(page(TEXT), look({ hidden: [line] }, { hidden: [line] }))).toEqual(["text not shown on a phone"]);
    // A page the baseline never opened in Chrome: nobody knows who hid the line.
    const now = shot(page(TEXT), look({ hidden: [line] }, { hidden: [line] }));
    expect(compare(shot(page(TEXT), null), now).map((f) => f.kind)).toEqual([]);
  });
  it("does not count decoration as a picture without words", () => {
    expect(readOutline(page('<h1>x</h1><canvas aria-hidden="true"></canvas><div aria-hidden="true"><canvas></canvas></div><div role="img" aria-label="A chart"><canvas></canvas></div><img src="/a.png" alt="">')).unnamed).toEqual([]);
  });
});

describe("the search map", () => {
  it("gives every content page one phrase that its title says, and no two pages the same one", () => {
    const titles = contentTitles(searchMap);
    const content = Object.fromEntries(Object.entries(searchMap).filter(([p]) => `en/${p}` in titles));
    expect(checkMap(content, titles).wrong).toEqual([]);
    expect(checkMap(searchMap, {}).wrong.filter((w: string) => w.includes("is wanted by"))).toEqual([]);
  });
  it("catches two pages that want one phrase, a title without it, and a page without a phrase", () => {
    const entry = (phrase: string) => ({ en: { phrase }, hinglish: { phrase: `${phrase} kya hai` } });
    const { wrong } = checkMap({ a: entry("order block"), b: entry("block order") }, { "en/a": "Order block", "en/b": "Candles", "hinglish/a": "Order block", "hinglish/b": "Order block", "en/c": "New" });
    expect(wrong.join("\n")).toMatch(/is wanted by \/a and \/b/);
    expect(wrong.join("\n")).toMatch(/"Candles" does not say "block order"/);
    expect(wrong.join("\n")).toMatch(/en\/c: has no search phrase/);
  });
});
