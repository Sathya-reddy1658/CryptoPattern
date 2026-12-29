import type { Element, ElementContent, Root, RootContent } from "hast";

/** Reads the structure of a text, never its words, and marks each block with the form it should take. */

type Node = Root | RootContent | ElementContent;
const isEl = (n: Node | undefined, ...names: string[]): n is Element => n?.type === "element" && (!names.length || names.includes(n.tagName));
const kids = (n: Element | Root, ...names: string[]) => (n.children as ElementContent[]).filter((c): c is Element => isEl(c, ...names));
const text = (n: Node): string => (n.type === "text" ? n.value : "children" in n ? (n.children as Node[]).map(text).join("") : "");
const mark = (n: Element, form: string, more: Record<string, string> = {}) => Object.assign(n.properties, { dataForm: form, ...more });
const el = (tagName: string, properties: Element["properties"], children: ElementContent[]): Element => ({ type: "element", tagName, properties, children });

/** "₹1,00,000", "about 20%", "-₹515", "12,500". Null when the cell does not start with a size. */
export function sizeOf(cell: string): number | null {
  const m = /^(?:about |lagbhag |kareeb |under |over )?([-−+]?)\s?[₹$]?\s?([\d,]+(?:\.\d+)?)\s?(%|x)?/i.exec(cell.trim());
  if (!m || !/\d/.test(m[2])) return null;
  return Number(m[2].replace(/,/g, "")) * (/[-−]/.test(m[1]) ? -1 : 1);
}
const toneOf = (cell: string) => (/^[-−]\s?[₹$]?\d/.test(cell) ? "down" : /^\+\s?[₹$]?\d/.test(cell) ? "up" : "");

function table(t: Element) {
  const head = kids(kids(t, "thead")[0] ?? t, "tr")[0];
  const rows = kids(kids(t, "tbody")[0] ?? t, "tr");
  if (!head || !rows.length) return;
  const names = kids(head, "th").map((c) => text(c).trim());
  const cells = rows.map((r) => kids(r, "td"));
  const words = cells.map((r) => r.map((c) => text(c).trim()));
  // Roles stay in place when the table is drawn as cards.
  t.properties.role = "table";
  for (const part of kids(t, "thead", "tbody")) part.properties.role = "rowgroup";
  head.properties.role = "row";
  kids(head, "th").forEach((c) => (c.properties.role = "columnheader"));
  rows.forEach((r) => (r.properties.role = "row"));
  cells.forEach((r, y) =>
    r.forEach((c, x) => {
      const tone = toneOf(words[y][x]);
      Object.assign(c.properties, { role: "cell", dataLabel: names[x] ?? "", ...(tone && { dataTone: tone }) });
    }),
  );
  const columns = names.length;
  const sizes = Array.from({ length: columns }, (_, x) => words.map((r) => sizeOf(r[x] ?? "")));
  const numeric = sizes.map((s, x) => x > 0 && s.every((v) => v !== null) && new Set(s).size > 1);
  if (columns <= 3 && numeric.some(Boolean) && rows.length >= 3) {
    const x = numeric.indexOf(true);
    const top = Math.max(...sizes[x].map((v) => Math.abs(v!)));
    cells.forEach((r, y) => {
      const c = r[x];
      c.properties.style = `--v:${(Math.abs(sizes[x][y]!) / top).toFixed(3)}`;
      c.properties.dataBar = sizes[x][y]! < 0 ? "down" : "up";
    });
    return mark(t, "meter");
  }
  if (!names[0] && columns >= 3) return mark(t, "versus", { style: `--cols:${columns - 1}` });
  if (columns === 2 && rows.length <= 8 && words.every((r) => (r[0]?.length ?? 0) <= 34)) return mark(t, "facts");
  mark(t, "ledger");
}

const firstOf = (li: Element) => {
  const inside = isEl(li.children.find((c) => c.type !== "text" || c.value.trim()), "p") ? kids(li, "p")[0] : li;
  return { inside, first: inside.children.find((c) => c.type !== "text" || c.value.trim()) };
};

function list(l: Element) {
  const items = kids(l, "li");
  if (l.tagName === "ol") return mark(l, "steps", { ...(l.properties.start ? { style: `--start:${Number(l.properties.start) - 1}` } : {}) });
  const pairs = items.map((i) => /^([^:]{1,26}): (.{1,26})$/.exec(text(i).trim()));
  if (items.length >= 2 && items.length <= 6 && pairs.every((p) => p && /\d/.test(p[2]))) {
    items.forEach((i, k) => {
      const [, name, value] = pairs[k]!;
      i.children = [el("span", { className: ["t-name"] }, [{ type: "text", value: `${name}: ` }]), el("strong", { className: ["t-value"] }, [{ type: "text", value }])];
    });
    return mark(l, "tickets");
  }
  if (items.every((i) => isEl(firstOf(i).first, "strong"))) return mark(l, items.length === 2 ? "fork" : "cases");
  mark(l, "dots");
}

function paragraph(p: Element) {
  const all = text(p).trim();
  const loud = kids(p, "strong").find((s) => text(s).trim().length >= 24 && text(s).trim().split(/\s+/).length >= 4);
  if (loud) return mark(p, "rule");
  if (all.length <= 46 && !kids(p, "a").length && /[.!?]$/.test(all)) mark(p, "beat");
}

export function designBlocks() {
  return (tree: Root) => {
    for (const n of tree.children as Node[]) {
      if (isEl(n, "table")) table(n);
      else if (isEl(n, "ul", "ol")) list(n);
      else if (isEl(n, "p")) paragraph(n);
      else if (isEl(n, "blockquote")) {
        mark(n, kids(n, "ol", "ul", "table").length ? "sheet" : "message");
        for (const inner of kids(n)) {
          if (isEl(inner, "table")) table(inner);
          else if (isEl(inner, "ol", "ul")) list(inner);
        }
      }
    }
  };
}
