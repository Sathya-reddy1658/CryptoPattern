/** Just enough HTML reading for our own pages. No package needed. */

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code) => {
    if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? all;
    return String.fromCodePoint(code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1)));
  });

const attrsOf = (tag) => {
  const found = {};
  for (const [, name, a, b, c] of tag.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g))
    found[name.toLowerCase()] ??= decode(a ?? b ?? c ?? "");
  return found;
};
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}(?=[\\s>/])((?:"[^"]*"|'[^']*'|[^>"'])*)>`, "gi"))].map((m) => attrsOf(m[1]));
const textOf = (html) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

export function readPage(html) {
  const jsonLd = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  // Tags that arrive after </head> are only moved into place by a browser, so they do not count.
  const headEnd = html.search(/<\/head>/i);
  const clean = (part) => part.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ");
  const head = clean(html.slice(0, headEnd));
  const body = clean(html.slice(headEnd));
  const meta = tags(head, "meta");
  const link = tags(head, "link");
  const values = (key) => meta.filter((m) => m.name === key || m.property === key).map((m) => m.content ?? "");
  return {
    lang: tags(html.slice(0, 5000), "html")[0]?.lang ?? null,
    titles: [...head.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => decode(m[1]).trim()),
    descriptions: values("description").map((d) => d.trim()),
    robots: values("robots").join(",").toLowerCase(),
    canonicals: link.filter((l) => l.rel === "canonical").map((l) => l.href),
    languages: Object.fromEntries(link.filter((l) => l.rel === "alternate" && l.hreflang).map((l) => [l.hreflang, l.href])),
    social: Object.fromEntries(meta.flatMap((m) => (/^(og|twitter|article):/.test(m.property ?? m.name ?? "") ? [[m.property ?? m.name, m.content ?? ""]] : []))),
    h1: [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => textOf(m[1])),
    ids: new Set([...body.matchAll(/<[a-z][^>]*?\s(?:id|name)="([^"]+)"/gi)].map((m) => decode(m[1]))),
    links: tags(body, "a").flatMap((a) => (a.href === undefined ? [] : [a.href])),
    text: textOf(body),
    jsonLd,
  };
}

const VOID = new Set("area base br col embed hr img input link meta source track wbr path circle rect line use stop polyline polygon ellipse image".split(" "));
const INLINE = new Set("a abbr b bdi code em i kbd mark q s small span strong sub sup time u wbr".split(" "));

/** What a page says and shows, read from its HTML alone, for the guard: headings, sentences, links and pictures in <main>. */
export function readOutline(html) {
  const jsonLd = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const body = html.slice(html.search(/<\/head>/i)).replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ");
  const out = { headings: [], links: [], allLinks: [], pictures: 0, files: [], unnamed: [], lateWords: 0, h1After: null, figures: 0, types: [] };
  const open = []; // { tag, late, hidden, main }
  let text = "";
  let heading = null;
  let link = null;
  const top = () => open.at(-1) ?? { late: false, hidden: false, main: false };
  for (const [token, close, name, attrs] of body.matchAll(/<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+|</gi)) {
    if (!name) {
      const words = decode(token);
      if (heading) heading.text += words;
      if (link) link.text += words;
      const at = top();
      if (at.late) out.lateWords += words.split(/\s+/).filter(Boolean).length;
      else if (at.main && !at.hidden) text += words;
      continue;
    }
    const tag = name.toLowerCase();
    if (!INLINE.has(tag) && top().main) text += "\n";
    if (close) {
      const at = open.findLastIndex((o) => o.tag === tag);
      if (at >= 0) open.length = at;
      if (tag === heading?.tag) {
        out.headings.push({ level: Number(tag[1]), text: heading.text.replace(/\s+/g, " ").trim(), id: heading.id });
        heading = null;
      }
      if (link && tag === "a") link = null;
      continue;
    }
    const a = attrsOf(attrs);
    const up = top();
    const now = {
      tag,
      main: up.main || tag === "main",
      // React sends slow parts of a page at the end, hidden, and a script moves them into place.
      late: up.late || (a.hidden !== undefined && /^S:/.test(a.id ?? "")),
      // For readers, not for search engines: used only to judge pictures and labels.
      hidden: up.hidden || a["aria-hidden"] === "true",
      // The words of the frame describe everything drawn inside it.
      named: up.named || (a.role === "img" && Boolean(a["aria-label"] || a["aria-labelledby"])),
    };
    if (/^h[1-6]$/.test(tag)) {
      if (tag === "h1" && out.h1After === null) out.h1After = text.split(/\s+/).filter(Boolean).length;
      heading = { tag, text: "", id: a.id };
    }
    if (tag === "a" && a.href !== undefined) {
      link = { href: a.href, text: a["aria-label"] ?? "" };
      out.allLinks.push(link);
      if (now.main) out.links.push(link);
    }
    if (tag === "figure") out.figures++;
    if (tag === "img" || (a.role === "img" && !now.hidden)) {
      out.pictures++;
      const label = tag === "img" ? a.alt : a["aria-label"] || a["aria-labelledby"];
      if (tag === "img") out.files.push(a.src ?? a.srcset ?? "");
      if (label === undefined || (tag !== "img" && !label)) out.unnamed.push(tag === "img" ? `img ${a.src ?? ""}` : `${tag} with role="img"`);
    } else if (tag === "canvas" && !now.hidden && !up.named && !a["aria-label"] && !a["aria-labelledby"]) out.unnamed.push("canvas");
    if (!VOID.has(tag) && !attrs.trim().endsWith("/")) open.push(now);
  }
  for (const j of jsonLd) {
    try {
      out.types.push(...[JSON.parse(j)].flat().map((i) => i["@type"]));
    } catch {
      out.types.push("unreadable");
    }
  }
  const lines = text.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  return { ...out, lines, words: lines.join(" ").split(" ").filter(Boolean).length };
}
