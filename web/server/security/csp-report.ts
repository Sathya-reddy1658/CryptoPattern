import { z } from "zod";

/** The two shapes browsers use: the old report-uri one, and the newer Reporting API with several in a list. */
const old = z.object({
  "csp-report": z.object({
    "document-uri": z.string().optional(),
    "effective-directive": z.string().optional(),
    "violated-directive": z.string().optional(),
    "blocked-uri": z.string().optional(),
  }),
});
const modern = z.array(z.object({ type: z.string(), body: z.object({ documentURL: z.string().optional(), effectiveDirective: z.string().optional(), blockedURL: z.string().optional() }).nullish() })).max(20);

export interface Blocked {
  rule: string;
  /** A host name, or a word such as "inline". Never a whole address: it can hold someone's data. */
  blocked: string;
  page: string;
}

function tidy(rule = "", blocked = "", page = "", site: string): Blocked | null {
  const directive = rule.split(" ")[0];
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

/** What was blocked on our own pages. Everything else in the report is dropped. */
export function readReport(value: unknown, site: string): Blocked[] {
  const one = old.safeParse(value);
  const found = one.success
    ? [tidy(one.data["csp-report"]["effective-directive"] ?? one.data["csp-report"]["violated-directive"], one.data["csp-report"]["blocked-uri"], one.data["csp-report"]["document-uri"], site)]
    : (modern.safeParse(value).data ?? [])
        .filter((r) => r.type === "csp-violation")
        .map(({ body }) => tidy(body?.effectiveDirective, body?.blockedURL, body?.documentURL, site));
  return [...new Map(found.flatMap((b) => (b ? [[JSON.stringify(b), b] as const] : []))).values()];
}
