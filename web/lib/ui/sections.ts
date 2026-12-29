/** Lines only the owner can write are marked [OWNER: ...]. They never reach a page: the line goes, and so does a lead-in or a question left hanging. */
export function withoutOwnerNotes(md: string): string {
  return md
    .split("\n")
    .map((line) => {
      if (!line.includes("[OWNER")) return line;
      const rest = line.replace(/\s*\[OWNER[^\]]*\]/g, "").replace(/(^|[.!?]\s+)[^.!?]*[:?]\s*$/, "$1");
      return rest.replace(/^[-*>\s]+$/, "").trimEnd();
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

/** The old teaser for the next lesson. The page now links it from the course map, which has a different order. */
export const withoutTeaser = (md: string) => md.replace(/\n(Next|Final|Agla|Aakhri) episode:[^\n]*\s*$/, "").trim();

export interface Section {
  id: string;
  heading: string;
  md: string;
}

/** The part at the end that asks people to do something. */
export const isTask = (s: Section) => /^(do this now|abhi karo)$/i.test(s.heading);

/** Cuts a page at its H2 headings, so charts and tasks can sit between the parts. */
export function splitBody(body: string): { intro: string; sections: Section[] } {
  const [intro, ...rest] = withoutOwnerNotes(body).split(/^## /m);
  return {
    intro: intro.trim(),
    sections: rest
      .map((part) => {
        const cut = part.indexOf("\n");
        const heading = (cut === -1 ? part : part.slice(0, cut)).trim();
        return { id: slugify(heading), heading, md: cut === -1 ? "" : part.slice(cut + 1).trim() };
      })
      .filter((s) => s.md),
  };
}

/** "Stop loss: the exit you choose first" is the word "Stop loss". */
export const wordName = (title: string) => title.split(/[:?]/)[0].replace(/ (explained|ka matlab|kya hai|kya hota hai)$/i, "");
