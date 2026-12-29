import * as S from "./site.mjs";

/** A plain reading of robots.txt: the longest matching rule wins, and allow wins a tie. */
export function robotsAllows(robotsTxt, bot, path) {
  const groups = [];
  let open = false;
  for (const line of robotsTxt.split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean)) {
    const at = line.indexOf(":");
    const key = line.slice(0, at).trim().toLowerCase();
    const value = line.slice(at + 1).trim();
    if (key === "user-agent") {
      if (!open) groups.push({ bots: [], rules: [] });
      groups.at(-1).bots.push(value.toLowerCase());
      open = true;
    } else {
      open = false;
      if ((key === "allow" || key === "disallow") && value) groups.at(-1)?.rules.push({ allow: key === "allow", value });
    }
  }
  const own = groups.filter((g) => g.bots.includes(bot.toLowerCase()));
  const rules = (own.length ? own : groups.filter((g) => g.bots.includes("*"))).flatMap((g) => g.rules);
  const hit = rules.filter((r) => path.startsWith(r.value)).sort((a, b) => b.value.length - a.value.length || b.allow - a.allow)[0];
  return hit ? hit.allow : true;
}

const W3C = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;
/** "Now" is India time: a page checked today in India is not in the future. */
export const dateProblem = (value, now) => {
  if (typeof value !== "string" || !W3C.test(value) || Number.isNaN(Date.parse(value))) return `"${value}" is not a valid date`;
  const today = new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
  const future = value.length === 10 ? value > today : Date.parse(value) > now;
  return future ? `${value} is in the future` : null;
};

/**
 * `site` is everything the crawl collected:
 *   pages      Map path -> { status, robotsHeader, html, ...readPage(html) }
 *   redirects  Map path -> { status, to }           addresses that answered with a redirect
 *   built      Set of the pages made by the build; madeUp: Map path -> status, for addresses that do not exist
 *   images     Map url -> { status, type, bytes, width, height }
 *   sitemap    { status, entries: [{ url, lastmod, languages }] }, robotsTxt, addresses, planted secrets to look for
 */
const read = new WeakMap();

export function check(site, now = Date.now()) {
  const problems = [];
  const warnings = [];
  const fail = (rule, path, detail) => problems.push({ rule, path, detail });
  const warn = (rule, path, detail) => warnings.push({ rule, path, detail });
  const { pages, redirects, images, sitemap, robotsTxt } = site;
  const toPath = (url) => (url === S.SITE ? "/" : url?.startsWith(`${S.SITE}/`) ? url.slice(S.SITE.length) || "/" : null);
  const good = [...pages].filter(([, p]) => p.status === 200);
  const noindex = (p) => /noindex|none/.test(`${p.robots},${p.robotsHeader ?? ""}`);
  const indexable = new Set(good.filter(([, p]) => !noindex(p)).map(([path]) => path));

  const kb = (bytes) => Math.round(bytes / 1024);
  const weights = good.map(([, p]) => p.html.length).sort((a, b) => a - b);
  const typical = weights[weights.length >> 1] ?? 0;

  // Answers, redirects and links
  for (const [path, page] of pages) if (page.status !== 200 && !(page.status === 404 && S.MAY_BE_HIDDEN.has(path))) fail("not-200", path, `answers ${page.status}`);
  for (const [path, { to }] of redirects) if (redirects.has(to)) fail("redirect-chain", path, `goes to ${to}, which redirects again to ${redirects.get(to).to}`);
  for (const [path, status] of site.madeUp) if (status !== 404) fail("soft-404", path, `nothing is there, but it answers ${status}`);
  const linked = new Set();
  for (const [path, page] of good) {
    const seen = new Set();
    for (const href of page.links) {
      if (seen.has(href)) continue;
      seen.add(href);
      if (/^(mailto|tel):/.test(href)) continue;
      let url;
      try {
        url = new URL(href, S.SITE + path);
      } catch {
        fail("broken-link", path, `cannot read the link "${href}"`);
        continue;
      }
      if (url.origin !== S.SITE) continue;
      let target = url.pathname;
      if (redirects.has(target)) {
        warn("link-to-redirect", path, `links to ${target}, which has moved to ${redirects.get(target).to}`);
        target = redirects.get(target).to.split("#")[0];
      }
      if (/^\/(api|admin)(\/|$)/.test(target)) continue;
      if (target !== path) linked.add(target);
      const to = pages.get(target);
      if (!to || to.status !== 200) fail("broken-link", path, `${href} answers ${to?.status ?? "nothing"}`);
      else if (S.isContentPage(target) && !site.built.has(target)) fail("broken-link", path, `${href}: there is no such page, although it answers 200`);
      else if (url.hash.length > 1 && !to.ids.has(decodeURIComponent(url.hash.slice(1)))) fail("broken-anchor", path, `${href}: no such place on that page`);
    }
  }
  for (const address of site.addresses) {
    const end = redirects.get(address)?.to.split("#")[0] ?? address;
    if (pages.get(end)?.status !== 200) fail("address-gone", address, "worked before, and now has no page and no redirect");
  }

  // PRO sentences by their first letters, so that a page is read once, not once per sentence
  const START = 16;
  const proStarts = new Map();
  for (const [lesson, sentences] of site.proSentences)
    for (const s of sentences) proStarts.set(s.slice(0, START), [...(proStarts.get(s.slice(0, START)) ?? []), [s, lesson]]);

  /** Text that must never be public. Reading a page for this is slow, so an unchanged page is read once. */
  function secretsIn(page) {
    const known = read.get(page);
    if (known) return known;
    const found = [];
    if (/PLACEHOLDER|\[OWNER/.test(page.html)) found.push(["placeholder", /PLACEHOLDER|\[OWNER/.test(page.text) ? "visible on the page" : "in the page's data, not visible"]);
    // Page data is text inside a script, with its own escapes (\\n, \\", \\u003c), so both forms are searched.
    if (proStarts.size) {
      const text = `${normal(page.text)} | ${normal(page.html.replace(/\\+(u003[ce]|[n"])/g, " "))}`;
      const hits = new Map();
      for (let at = 0; at >= 0; at = text.indexOf(" ", at + 1)) {
        const from = at && at + 1;
        for (const [sentence, lesson] of proStarts.get(text.slice(from, from + START)) ?? [])
          if (text.startsWith(sentence, from)) hits.set(lesson, (hits.get(lesson) ?? new Set()).add(sentence));
      }
      for (const [lesson, sentences] of hits) found.push(["pro-text", `${sentences.size} sentences from the PRO lesson "${lesson}"`]);
    }
    for (const { signal, numbers } of site.lockedNumbers) {
      const shown = numbers.filter((n) => new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?![\\d]|\\.\\d)`).test(page.html.replace(/(\d),(?=\d)/g, "$1")));
      if (shown.length) found.push(["locked-signal", `shows ${shown.length} hidden numbers of signal ${signal}`]);
    }
    read.set(page, found);
    return found;
  }

  // Tags on each page
  const same = { title: new Map(), description: new Map() };
  for (const [path, page] of good) {
    const language = S.languageOf(path);
    const index = indexable.has(path);
    const single = /^\/(hinglish\/)?signals\/./.test(path);
    for (const [name, list] of [["title", page.titles], ["description", page.descriptions]]) {
      if (list.length !== 1 || !list[0]) fail(`${name}-missing`, path, list.length > 1 ? `has ${list.length}` : `has no ${name}`);
      else {
        const key = `${language} ${list[0].toLowerCase()}`;
        // Two different single signals share one text on purpose. They are never in a search result.
        if (!single) same[name].set(key, [...(same[name].get(key) ?? []), path]);
        const [low, high] = S.WARN[name];
        if (index && (list[0].length < low || list[0].length > high)) warn(`${name}-length`, path, `${list[0].length} letters (aim for ${low} to ${high})`);
      }
    }
    if (page.h1.length !== 1 || !page.h1[0]) fail("h1", path, page.h1.length === 1 ? "the h1 is empty" : `has ${page.h1.length} h1 headings`);
    if (page.lang !== S.HTML_LANG[language]) fail("lang", path, `lang is "${page.lang}", should be "${S.HTML_LANG[language]}"`);

    if (single && page.canonicals.length === 0) void 0; // its address is only known on a visit, and it is noindex
    else if (page.canonicals.length !== 1) fail("canonical", path, `has ${page.canonicals.length} canonical links`);
    else if (toPath(page.canonicals[0]) !== path) fail("canonical", path, `points to ${page.canonicals[0]}`);

    if (S.isPrivate(path) && index) fail("private-indexable", path, "a personal page or a single signal must be noindex");
    if (!robotsAllows(robotsTxt, "Googlebot", path)) fail("robots-blocks-page", path, index ? "may be indexed, but robots.txt blocks it" : "robots.txt blocks it, so nobody can read its noindex");

    // Language pairs
    const pair = { en: S.inLanguage(path, "en"), hinglish: S.inLanguage(path, "hinglish") };
    const both = indexable.has(pair.en) && indexable.has(pair.hinglish);
    const expected = index && both ? { [S.HREFLANG.en]: pair.en, [S.HREFLANG.hinglish]: pair.hinglish, "x-default": pair.en } : {};
    for (const code of new Set([...Object.keys(expected), ...Object.keys(page.languages)])) {
      const got = page.languages[code];
      if (!expected[code]) fail("hreflang", path, `"${code}" points to ${got}, which is not a matching page that may be indexed`);
      else if (toPath(got) !== expected[code]) fail("hreflang", path, `"${code}" ${got ? `points to ${got}` : "is missing"}, should be ${expected[code]}`);
    }

    // Link previews
    const missing = S.SHARE_TAGS.filter((t) => !page.social[t] && !(single && t === "og:url"));
    if (missing.length) fail("share-tags", path, `missing ${missing.join(", ")}`);
    if (page.social["og:url"] && toPath(page.social["og:url"]) !== path) fail("share-tags", path, `og:url points to ${page.social["og:url"]}`);
    for (const url of new Set([page.social["og:image"], page.social["twitter:image"]].filter(Boolean))) {
      const image = images.get(url);
      const wrong = !toPath(url) ? "is not an absolute address on this site"
        : !image || image.status !== 200 ? `answers ${image?.status ?? "nothing"}`
        : !S.IMAGE.address.test(toPath(url)) ? "is at an address that other websites may not show (use /og/, opengraph-image or twitter-image)"
        : image.policy === "same-origin" || image.policy === "same-site" ? `answers with Cross-Origin-Resource-Policy: ${image.policy}, so WhatsApp and others cannot show it`
        : !/^image\/(png|jpeg)/.test(image.type) ? `is ${image.type}, not PNG or JPEG`
        : image.width !== S.IMAGE.width || image.height !== S.IMAGE.height ? `is ${image.width} x ${image.height}`
        : image.bytes > S.IMAGE.maxBytes ? `is ${Math.round(image.bytes / 1024)} KB`
        : null;
      if (wrong) fail("share-image", path, `${url} ${wrong}`);
    }

    structuredData(path, page);

    for (const [rule, detail] of secretsIn(page)) fail(rule, path, detail);
    if (index && page.html.length > Math.max(S.WARN.htmlBytes, typical * S.WARN.timesTypical)) warn("page-weight", path, `${kb(page.html.length)} KB of HTML, the typical page has ${kb(typical)}`);
  }
  for (const [name, map] of Object.entries(same)) for (const [, paths] of map) if (paths.length > 1) for (const path of paths) fail(`${name}-duplicate`, path, `same ${name} as ${paths.filter((p) => p !== path).slice(0, 3).join(", ")}`);
  for (const path of indexable) if (!linked.has(path) && !S.isHome(path)) warn("no-link-in", path, "no other page links here");

  function structuredData(path, page) {
    const items = [];
    for (const text of page.jsonLd) {
      try {
        const data = JSON.parse(text);
        for (const item of [data].flat()) {
          if (item?.["@context"] !== "https://schema.org") fail("structured-data", path, "an item has no schema.org context");
          items.push(item);
        }
      } catch (error) {
        fail("structured-data", path, `cannot be read: ${error.message}`);
      }
    }
    const walk = (node, top) => {
      if (Array.isArray(node)) return node.forEach((n) => walk(n, top));
      if (!node || typeof node !== "object") return;
      const type = node["@type"];
      if (type !== undefined) {
        if (!S.ALLOWED_TYPES.has(type)) fail("structured-data", path, `type "${type}" is retired or not a fit`);
        const empty = (S.REQUIRED_FIELDS[type] ?? []).filter((k) => node[k] === undefined || node[k] === "" || node[k]?.length === 0);
        if (empty.length) fail("structured-data", path, `${type} has no ${empty.join(", ")}`);
        for (const key of ["dateModified", "datePublished", "uploadDate"]) if (node[key] !== undefined) {
          const wrong = dateProblem(node[key], now);
          if (wrong) fail("structured-data", path, `${type} ${key}: ${wrong}`);
        }
      }
      Object.values(node).forEach((n) => walk(n, false));
    };
    items.forEach((i) => walk(i, true));
    const types = items.map((i) => i?.["@type"]);
    const need = S.isHome(path) ? ["Organization", "WebSite"] : S.isListPage(path) ? ["BreadcrumbList"] : S.isContentPage(path) && indexable.has(path) ? ["Article", "BreadcrumbList"] : [];
    for (const type of need) if (!types.includes(type)) fail("structured-data", path, `no ${type} data`);
    for (const list of items.filter((i) => i?.["@type"] === "BreadcrumbList")) {
      const steps = list.itemListElement ?? [];
      if (steps.some((s, i) => s.position !== i + 1)) fail("structured-data", path, "breadcrumb steps are out of order");
      for (const s of steps) if (pages.get(toPath(s.item))?.status !== 200) fail("structured-data", path, `breadcrumb "${s.name}" goes to ${s.item}, which is not a page`);
      if (toPath(steps.at(-1)?.item) !== path) fail("structured-data", path, "the last breadcrumb is not this page");
    }
    const article = items.find((i) => i?.["@type"] === "Article");
    if (article) {
      if (article.mainEntityOfPage && toPath(article.mainEntityOfPage) !== path) fail("structured-data", path, `Article is about ${article.mainEntityOfPage}`);
      if (article.image && page.social["og:image"] && article.image !== page.social["og:image"]) fail("structured-data", path, "Article image differs from the share image");
      page.updated = article.dateModified;
    }
  }

  // Sitemap
  if (sitemap.status !== 200) fail("sitemap", "/sitemap.xml", `answers ${sitemap.status}`);
  if (sitemap.isStatic === false) fail("sitemap", "/sitemap.xml", "is made again on every visit, so its dates may drift");
  const listed = new Map();
  for (const e of sitemap.entries) {
    const path = toPath(e.url);
    if (!path) fail("sitemap", e.url, "is not on this site");
    else if (listed.has(path)) fail("sitemap", path, "is listed twice");
    listed.set(path, e);
    if (path && !indexable.has(path)) fail("sitemap", path, `is in the sitemap, but ${redirects.has(path) ? "redirects" : pages.get(path)?.status !== 200 ? "is not a page" : "is noindex"}`);
    if (e.lastmod !== undefined) {
      const wrong = dateProblem(e.lastmod, now);
      if (wrong) fail("sitemap-date", path ?? e.url, wrong);
      const updated = pages.get(path)?.updated;
      if (updated && !wrong && updated.slice(0, 10) !== e.lastmod.slice(0, 10)) fail("sitemap-date", path, `sitemap says ${e.lastmod}, the page says ${updated}`);
    }
    const onPage = pages.get(path)?.languages ?? {};
    if (path && indexable.has(path) && JSON.stringify(Object.entries(e.languages).sort()) !== JSON.stringify(Object.entries(onPage).sort())) fail("sitemap", path, "its language links differ from those on the page");
  }
  for (const path of indexable) if (!listed.has(path)) fail("sitemap", path, "may be indexed, but is not in the sitemap");

  // robots.txt
  if (!robotsTxt.includes(`Sitemap: ${S.SITE}/sitemap.xml`)) fail("robots", "/robots.txt", "does not name the sitemap");
  for (const bot of S.SEARCH_BOTS) {
    if (!robotsAllows(robotsTxt, bot, "/academy")) fail("robots", "/robots.txt", `blocks the search bot ${bot}`);
    for (const path of S.CLOSED) if (robotsAllows(robotsTxt, bot, path)) fail("robots", "/robots.txt", `lets ${bot} into ${path}`);
  }
  for (const bot of S.TRAINING_BOTS) if (robotsAllows(robotsTxt, bot, "/academy")) fail("robots", "/robots.txt", `lets the training bot ${bot} in`);

  return { problems, warnings, indexable: [...indexable].sort(), typicalKb: kb(typical) };
}

/** Same form for page text and lesson text: letters and digits only. */
export const normal = (s) => s.toLowerCase().replace(/[^a-z0-9₹]+/g, " ");
