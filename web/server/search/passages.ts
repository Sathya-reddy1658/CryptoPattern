import { withoutOwnerNotes } from "@/lib/ui/sections";

/** Long enough for one idea, short enough that a few fit in a question to the model. */
const MAX = 1100;

export interface Passage {
  heading: string;
  body: string;
}

/** Turns Markdown into the words a reader sees. */
export function plainText(md: string): string {
  return md
    .replace(/<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/<\/?[A-Za-z][^>]*>/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\|?[\s:|-]+\|[\s:|-]*$/gm, "")
    .replace(/^\|(.*)\|\s*$/gm, (_, row: string) => row.split("|").map((c) => c.trim()).join(", "))
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/(^|[^\w*])\*([^*\n]+)\*/g, "$1$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function pieces(text: string): string[] {
  const out: string[] = [];
  let current = "";
  for (const paragraph of text.split(/\n\n+/)) {
    if (current && current.length + paragraph.length > MAX) {
      out.push(current);
      current = "";
    }
    current = current ? `${current}\n\n${paragraph}` : paragraph;
  }
  return current ? [...out, current] : out;
}

/** `lead` holds what the page says about itself: description, promise and summary. */
export function toPassages(markdown: string, lead: string[]): Passage[] {
  const [intro, ...sections] = withoutOwnerNotes(markdown).split(/^## /m);
  const cut = (part: string) => {
    const end = part.indexOf("\n");
    return end < 0 ? { heading: part, md: "" } : { heading: part.slice(0, end), md: part.slice(end + 1) };
  };
  return [{ heading: "", md: [...lead.filter(Boolean), intro].join("\n\n") }, ...sections.map(cut)].flatMap(({ heading, md }) =>
    pieces(plainText(md)).map((body) => ({ heading: plainText(heading), body })),
  );
}
