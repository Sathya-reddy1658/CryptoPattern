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
