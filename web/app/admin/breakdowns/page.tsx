import Link from "next/link";
import { adminPage } from "@/server/admin/page";
import { listBreakdowns } from "@/server/breakdowns/breakdowns";
import { AdminHeader, Submit, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function BreakdownsPage({ searchParams }: PageProps<"/admin/breakdowns">) {
  await adminPage("/admin/breakdowns");
  const { cursor } = await searchParams;
  const [, time, id] = /^(\d{1,14})_([0-9a-f-]{36})$/.exec(String(cursor)) ?? [];
  const { breakdowns, nextCursor } = await listBreakdowns({ seesAll: true }, id ? { publishedAt: new Date(Number(time)), id } : undefined);
  return (
    <>
      <AdminHeader title="Trade breakdowns" />
      <main className="max-w-2xl space-y-6">
        <p>
          To write one, open a finished signal under <Link href="/admin/signals?tab=closed" prefetch={false} className="underline">Signals, Closed</Link>. Everyone can read
          the latest breakdown. The rest are for PRO.
        </p>
        {breakdowns.length === 0 && <p>None yet.</p>}
        <ul className="divide-y divide-neutral-300">
          {breakdowns.map((b) => (
            <li key={b.signalId} className="space-y-2 py-3">
              <a href={`/admin/signals/${b.signalId}#breakdown`} className="block font-bold underline">
                {b.example && "[Example] "}
                {b.title}
              </a>
              <span className="block text-sm text-neutral-600">
                {b.coin} {b.direction}, published <Time at={new Date(b.publishedAt)} />
              </span>
              <details>
                <summary className="cursor-pointer">Remove</summary>
                <form method="post" action="/api/admin/breakdowns/remove" className="mt-2 space-y-2">
                  <input type="hidden" name="signalId" value={b.signalId} />
                  <label className="flex gap-2">
                    <input type="checkbox" name="confirm" value="yes" required />
                    <span>Delete this text. The signal itself stays.</span>
                  </label>
                  <Submit>Remove breakdown</Submit>
                </form>
              </details>
            </li>
          ))}
        </ul>
        {nextCursor && (
          <a href={`/admin/breakdowns?cursor=${nextCursor}`} className="underline">
            Older
          </a>
        )}
      </main>
    </>
  );
}
