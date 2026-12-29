import { z } from "zod";

const report = z.object({
  "csp-report": z.object({
    "document-uri": z.string(),
    "effective-directive": z.string().optional(),
    "violated-directive": z.string().optional(),
    "blocked-uri": z.string(),
  }),
});

export interface Blocked {
  rule: string;
  /** A host name, or a word such as "inline". Never a whole address: it can hold someone's data. */
  blocked: string;
  page: string;
}

/** What was blocked on one of our own pages, or null. Everything else in the report is dropped. */
export function readReport(value: unknown, site: string): Blocked | null {
  const found = report.safeParse(value).data?.["csp-report"];
  if (!found) return null;
  const { "blocked-uri": blocked, "document-uri": page } = found;
  // Older browsers send the whole line of the policy here.
  const directive = (found["effective-directive"] ?? found["violated-directive"] ?? "").split(" ")[0];
  if (!/^[a-z-]{3,40}$/.test(directive) || !URL.canParse(page) || new URL(page).origin !== site) return null;
  let what: string;
  if (/^[a-z-]{1,30}$/.test(blocked)) what = blocked;
  else if (URL.canParse(blocked)) {
    const url = new URL(blocked);
    // A visitor's own browser extensions are not our business.
    if (/extension/.test(url.protocol)) return null;
    what = url.host || url.protocol.slice(0, -1);
  } else return null;
  return { rule: directive, blocked: what.slice(0, 100), page: new URL(page).pathname.slice(0, 200) };
}
