/**
 * Plants one fault at a time in a copy of what the crawl read, runs the same rules, and expects exactly that rule to complain
 * about that page. A rule that cannot be shown to fail is not a check.
 */
import { readPage } from "./html.mjs";
import * as S from "./site.mjs";

const LESSON = "/academy/what-is-crypto-trading";
const OTHER = "/academy/coins-tokens-and-stablecoins";
const TWIN = "/hinglish/academy/what-is-crypto-trading";
const DAY = 86_400_000;

const cut = (pattern) => (html) => html.replace(pattern, "");
const inBody = (extra) => (html) => html.replace("</body>", `${extra}</body>`);
const inHead = (extra) => (html) => html.replace("</head>", `${extra}</head>`);
const jsonLd = (data) => inBody(`<script type="application/ld+json">${typeof data === "string" ? data : JSON.stringify({ "@context": "https://schema.org", ...data })}</script>`);

/** [what is wrong, the rule that must catch it, the page, how to break it] */
const PAGE_FAULTS = [
  ["title removed", "title-missing", LESSON, cut(/<title>[\s\S]*?<\/title>/)],
  ["second title", "title-missing", LESSON, inHead("<title>Another</title>")],
  ["title sent after </head>", "title-missing", LESSON, (h) => h.replace(/<title>[\s\S]*?<\/title>/, "").replace("</body>", "<title>Late</title></body>")],
  ["description removed", "description-missing", LESSON, cut(/<meta name="description"[^>]*>/)],
  ["h1 removed", "h1", LESSON, cut(/<h1[\s\S]*?<\/h1>/)],
  ["second h1", "h1", LESSON, inBody("<h1>Again</h1>")],
  ["wrong language on a Hinglish page", "lang", TWIN, (h) => h.replace(/<html lang="[^"]*"/, '<html lang="en"')],
  ["canonical points to another page", "canonical", LESSON, (h) => h.replace(/(<link rel="canonical" href=")[^"]*/, `$1${S.SITE}${OTHER}`)],
  ["Hinglish canonical points to English", "canonical", TWIN, (h) => h.replace(/(<link rel="canonical" href=")[^"]*/, `$1${S.SITE}${LESSON}`)],
  ["canonical removed", "canonical", LESSON, cut(/<link rel="canonical"[^>]*>/)],
  ["language links removed on one side", "hreflang", TWIN, (h) => h.replace(/<link rel="alternate" hrefLang="[^"]*"[^>]*>/gi, "")],
  ["language link to the wrong page", "hreflang", LESSON, (h) => h.replace(/(hrefLang="hi-Latn" href=")[^"]*/i, `$1${S.SITE}/hinglish`)],
  ["noindex on a page in the sitemap", "sitemap", LESSON, inHead('<meta name="robots" content="noindex">')],
  ["account page may be indexed", "private-indexable", "/account", cut(/<meta name="robots"[^>]*>/)],
  ["share image tag removed", "share-tags", LESSON, cut(/<meta property="og:image"[^>]*>/)],
  ["link to a page that is not there", "broken-link", LESSON, inBody('<a href="/academy/no-such-lesson">x</a>')],
  ["link to a place that is not there", "broken-anchor", LESSON, inBody(`<a href="${OTHER}#no-such-place">x</a>`)],
  ["FAQ data (retired)", "structured-data", LESSON, jsonLd({ "@type": "FAQPage", mainEntity: [] })],
  ["Product data with a rating", "structured-data", "/pro", jsonLd({ "@type": "Product", name: "PRO", aggregateRating: { "@type": "AggregateRating", ratingValue: 5 } })],
  ["structured data that cannot be read", "structured-data", LESSON, jsonLd('{"@type": "Article",}')],
  ["Article without a headline", "structured-data", LESSON, (h) => h.replace(/"headline":"[^"]*",/, "")],
  ["Article date in the future", "structured-data", LESSON, (h) => h.replace(/"dateModified":"[^"]*"/, `"dateModified":"${new Date(Date.now() + 3 * DAY).toISOString()}"`)],
  ["breadcrumb to a missing page", "structured-data", LESSON, (h) => h.replace(`"item":"${S.SITE}/academy"`, `"item":"${S.SITE}/lessons-old"`)],
  ["PLACEHOLDER on the page", "placeholder", "/about", inBody("<p>PLACEHOLDER: contact email</p>")],
  ["PLACEHOLDER only in the page data", "placeholder", "/about", inBody('<script>self.__next_f.push([1,"PLACEHOLDER: x"])</script>')],
];

export function runFaults(site, check) {
  const before = new Set(check(site).problems.map((p) => `${p.rule}|${p.path}|${p.detail}`));
  let caught = 0;
  const missed = [];
  const skipped = [];
  const expect = (name, rule, path, broken) => {
    const fresh = check(broken).problems.filter((p) => !before.has(`${p.rule}|${p.path}|${p.detail}`));
    if (fresh.some((p) => p.rule === rule && p.path === path)) caught++;
    else missed.push(`${name}: expected ${rule} on ${path}, got ${fresh.map((p) => `${p.rule} on ${p.path}`).slice(0, 3).join(", ") || "nothing new"}`);
  };
  const withPage = (path, page) => ({ ...site, pages: new Map(site.pages).set(path, page) });
  const withHtml = (path, change) => {
    const page = site.pages.get(path);
    const html = change(page.html);
    if (html === page.html) return null;
    return withPage(path, { ...page, html, ...readPage(html) });
  };
  const planted = [];
  const page = (name, rule, path, change) => {
    planted.push(name);
    const broken = withHtml(path, change);
    if (broken) expect(name, rule, path, broken);
    else skipped.push(`${name}: ${path} has nothing to break yet`);
  };
  const whole = (name, rule, path, broken) => {
    planted.push(name);
    expect(name, rule, path, broken);
  };

  for (const fault of PAGE_FAULTS) page(...fault);
  const title = site.pages.get(OTHER).html.match(/<title>[\s\S]*?<\/title>/)?.[0];
  page("same title on two pages", "title-duplicate", LESSON, (h) => h.replace(/<title>[\s\S]*?<\/title>/, title));
  const description = site.pages.get(OTHER).html.match(/<meta name="description"[^>]*>/)?.[0];
  page("same description on two pages", "description-duplicate", LESSON, (h) => h.replace(/<meta name="description"[^>]*>/, description));

  whole("page answers 500", "not-200", LESSON, withPage(LESSON, { ...site.pages.get(LESSON), status: 500 }));
  whole("page answers 404", "not-200", LESSON, withPage(LESSON, { ...site.pages.get(LESSON), status: 404 }));
  if (site.pages.get("/contact")?.status === 404) page("link to the hidden contact page", "broken-link", LESSON, inBody('<a href="/contact">x</a>'));
  whole("noindex sent as a header", "sitemap", LESSON, withPage(LESSON, { ...site.pages.get(LESSON), robotsHeader: "noindex" }));
  whole("a redirect to a redirect", "redirect-chain", "/old", { ...site, redirects: new Map([...site.redirects, ["/old", { status: 308, to: "/older" }], ["/older", { status: 308, to: LESSON }]]) });
  whole("an old address is gone", "address-gone", "/lessons/first-lesson", { ...site, addresses: [...site.addresses, "/lessons/first-lesson"] });

  whole("made-up address answers 200", "soft-404", "/academy/other-made-up", { ...site, madeUp: new Map([...site.madeUp, ["/academy/other-made-up", 200]]) });
  const ghost = "/academy/no-such-lesson";
  const linking = withHtml(LESSON, inBody(`<a href="${ghost}">x</a>`));
  whole("link to a missing page that answers 200", "broken-link", LESSON, { ...linking, pages: linking.pages.set(ghost, site.pages.get(OTHER)) });

  const [first, ...rest] = site.sitemap.entries;
  const inMap = site.sitemap.entries.find((e) => e.url === S.SITE + LESSON);
  const others = site.sitemap.entries.filter((e) => e !== inMap);
  const map = (entries, more) => ({ ...site, sitemap: { ...site.sitemap, entries, ...more } });
  whole("page missing from the sitemap", "sitemap", LESSON, map(others));
  whole("account page in the sitemap", "sitemap", "/account", map([...site.sitemap.entries, { url: `${S.SITE}/account`, languages: {} }]));
  whole("sitemap date in the future", "sitemap-date", LESSON, map([...others, { ...inMap, lastmod: "2099-01-01" }]));
  whole("sitemap date without a time zone", "sitemap-date", LESSON, map([...others, { ...inMap, lastmod: "2026-01-01T10:00" }]));
  whole("sitemap date that differs from the page", "sitemap-date", LESSON, map([...others, { ...inMap, lastmod: "2020-01-01" }]));
  whole("sitemap made on every visit", "sitemap", "/sitemap.xml", map([first, ...rest], { isStatic: false }));
  whole("robots.txt blocks the account page", "robots-blocks-page", "/account", { ...site, robotsTxt: `User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /admin\nDisallow: /api/\n` });
  whole("robots.txt blocks a search bot", "robots", "/robots.txt", { ...site, robotsTxt: `User-agent: OAI-SearchBot\nDisallow: /\n\n${site.robotsTxt.replace(/^User-Agent: OAI-SearchBot\n/im, "")}` });
  whole("robots.txt opens the admin", "robots", "/robots.txt", { ...site, robotsTxt: `User-agent: *\nAllow: /\n` });

  const image = site.pages.get(LESSON).social["og:image"];
  if (image && site.images.has(image)) {
    const good = site.images.get(image);
    const withImage = (change) => ({ ...site, images: new Map(site.images).set(image, { ...good, ...change }) });
    whole("share image of 400 KB", "share-image", LESSON, withImage({ bytes: 400 * 1024 }));
    whole("share image with the wrong size", "share-image", LESSON, withImage({ width: 600 }));
    whole("share image closed to other websites", "share-image", LESSON, withImage({ policy: "same-origin" }));
    const moved = `${S.SITE}/share/en.png`;
    planted.push("share image at an address that is not exempt");
    expect("share image at an address that is not exempt", "share-image", LESSON, { ...withPage(LESSON, { ...site.pages.get(LESSON), social: { ...site.pages.get(LESSON).social, "og:image": moved } }), images: new Map(site.images).set(moved, good) });
    whole("share image not found", "share-image", LESSON, withImage({ status: 404 }));
  } else skipped.push("the share image faults: there is no share image yet");

  const [lesson, sentences] = site.proSentences[0] ?? [];
  if (lesson) {
    page("a PRO sentence on a free page", "pro-text", LESSON, inBody(`<p>${sentences[3]}</p>`));
    page("a PRO sentence only in the page data", "pro-text", LESSON, inBody(`<script>self.__next_f.push([1,"\\u003cp\\u003e${sentences[4]}\\n"])</script>`));
  } else skipped.push("PRO text faults: the PRO lessons are not here");
  const locked = site.lockedNumbers.find((l) => l.numbers.length);
  if (locked) page("a hidden signal number in the page data", "locked-signal", "/signals", inBody(`<script>self.__next_f.push([1,"entry ${locked.numbers[0]}"])</script>`));
  else skipped.push("locked signal fault: no test database");

  console.log(`\nPlanted faults: ${planted.length}, caught ${caught}, missed ${missed.length}, not possible yet ${skipped.length}`);
  for (const m of missed) console.log(`  MISSED  ${m}`);
  for (const m of skipped) console.log(`  skipped  ${m}`);
  return missed.length;
}
