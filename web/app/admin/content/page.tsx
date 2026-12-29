import { seoOverview, type SeoPageRow } from "@/lib/seo/overview";
import { adminPage } from "@/server/admin/page";
import { AdminHeader, Table, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

const LANGUAGE = { en: "English", hinglish: "Hinglish" };
const total = (counts: Record<string, number>) => Object.values(counts).reduce((a, b) => a + b, 0);

function Pages({ pages }: { pages: SeoPageRow[] }) {
  return (
    <Table head={["Page", "Reviewed by", "Reviewed on", "Facts checked", "Missing"]}>
      {pages.map((p) => (
        <tr key={p.path}>
          <td>
            {p.title || "No title"}
            <span className="block text-sm text-neutral-600">
              {p.path}
            </span>
          </td>
          <td>{p.reviewedBy || "Not written down"}</td>
          <td>{p.reviewedOn || "Not written down"}</td>
          <td>{p.updated || "No date"}</td>
          <td>{p.missing.join(", ") || "Nothing"}</td>
        </tr>
      ))}
    </Table>
  );
}

export default async function ContentStatusPage() {
  await adminPage("/admin/content");
  const { pages, counts, lastCheck: check } = seoOverview();
  const due = pages.filter((p) => p.reviewAgain);
  return (
    <>
      <AdminHeader title="Pages and search" />
      <main className="space-y-8">
        <p className="max-w-prose">
          A draft is not offered to Google. &quot;No review step&quot; are pages without a text file of their own, such as the signals list. You review a page by reading it and changing its file: status &quot;reviewed&quot;, plus the lines reviewedBy and reviewedOn (the date). There is no button for it on purpose.
        </p>
        <Table head={["Language", "Reviewed", "Draft", "No review step", "Something missing"]}>
          {(["en", "hinglish"] as const).map((locale) => (
            <tr key={locale}>
              <td>{LANGUAGE[locale]}</td>
              {(["reviewed", "draft", "open", "withSomethingMissing"] as const).map((what) => (
                <td key={what}>{counts[locale][what]}</td>
              ))}
            </tr>
          ))}
        </Table>

        <section>
          <h2 className="mb-2 text-xl font-bold">Last search check</h2>
          {!check && <p>No saved result yet. Run: npm run seo:check -- --save-result</p>}
          {check && (
            <>
              <p className="mb-2">
                <Time at={new Date(check.at)} />: {check.pages.toLocaleString("en-IN")} pages read, {total(check.problems)} problems, {total(check.warnings)} warnings
                {check.draftsAsReviewed && ". Drafts were checked as if you had already reviewed them"}.
              </p>
              {total(check.problems) + total(check.warnings) > 0 && (
                <Table head={["What", "Kind", "How many"]}>
                  {[...Object.entries(check.problems).map(([rule, n]) => ({ rule, n, kind: "Problem" })), ...Object.entries(check.warnings).map(([rule, n]) => ({ rule, n, kind: "Warning" }))].map((r) => (
                    <tr key={`${r.kind} ${r.rule}`}>
                      <td>{r.rule}</td>
                      <td>{r.kind}</td>
                      <td>{r.n}</td>
                    </tr>
                  ))}
                </Table>
              )}
              <p className="mt-2">The problems of each page are in the lists below, under &quot;Missing&quot;.</p>
            </>
          )}
        </section>

        <section>
          <h2 className="mb-2 text-xl font-bold">Not reviewed for 6 months ({due.length})</h2>
          {due.length === 0 && <p>None. Only reviewed pages are counted here.</p>}
          {(["en", "hinglish"] as const).map((locale) => {
            const own = due.filter((p) => p.locale === locale);
            return own.length > 0 && (
              <div key={locale}>
                <h3 className="font-bold">{LANGUAGE[locale]}</h3>
                <Pages pages={own} />
              </div>
            );
          })}
        </section>

        <section>
          <h2 className="mb-2 text-xl font-bold">All pages</h2>
          {(["en", "hinglish"] as const).flatMap((locale) =>
            (["reviewed", "draft", "open"] as const).map((status) => {
              const own = pages.filter((p) => p.locale === locale && p.status === status);
              return own.length > 0 && (
                <details key={`${locale} ${status}`} className="mb-4">
                  <summary className="cursor-pointer">
                    {LANGUAGE[locale]}, {status === "open" ? "no review step" : status} ({own.length})
                  </summary>
                  <Pages pages={own} />
                </details>
              );
            }),
          )}
        </section>

        <section>
          <h2 className="mb-2 text-xl font-bold">Google Search Console</h2>
          <p>Not connected. Clicks and searches will appear here later.</p>
        </section>
      </main>
    </>
  );
}
