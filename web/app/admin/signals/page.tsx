import Link from "next/link";
import type { SignalTab } from "@/lib/contracts";
import { adminPage } from "@/server/admin/page";
import { checkLog } from "@/server/signals/log";
import { keepFresh, lastChecked } from "@/server/signals/tracker";
import { listSignals } from "@/server/signals/view";
import { AdminHeader, percent, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

const TABS: Record<SignalTab, string> = { waiting: "Waiting", active: "Active", closed: "Closed" };

export default async function SignalsPage({ searchParams }: PageProps<"/admin/signals">) {
  await adminPage("/admin/signals");
  const { tab, cursor } = await searchParams;
  const status = typeof tab === "string" && tab in TABS ? (tab as SignalTab) : "active";
  await keepFresh();
  const [{ signals, counts, nextCursor }, check, checkedAt] = await Promise.all([
    listSignals({ status, cursor: Number(cursor) || undefined }, { seesAll: true }),
    checkLog(),
    lastChecked(),
  ]);
  return (
    <>
      <AdminHeader title="Signals" />
      <main className="space-y-6">
        <Link
          href="/admin/signals/new"
          prefetch={false}
          className="block rounded bg-neutral-900 p-4 text-center text-lg font-bold text-white sm:inline-block sm:px-8"
        >
          New signal
        </Link>
        <nav aria-label="Signal lists" className="flex gap-2">
          {(Object.keys(TABS) as SignalTab[]).map((key) => (
            <a
              key={key}
              href={`/admin/signals?tab=${key}`}
              aria-current={key === status ? "page" : undefined}
              className="flex-1 rounded border border-neutral-500 p-3 text-center aria-[current]:bg-neutral-200 aria-[current]:font-bold"
            >
              {TABS[key]} ({counts[key]})
            </a>
          ))}
        </nav>
        {signals.length === 0 && <p>Nothing here.</p>}
        <ul className="divide-y divide-neutral-300">
          {signals.map(
            (s) =>
              !s.locked && (
                <li key={s.id}>
                  <a href={`/admin/signals/${s.id}`} className="block py-3">
                    <span className="block font-bold">
                      {s.example && "[Example] "}
                      {s.coin} {s.direction}, {s.timeframe}: {s.status}
                      {s.resultAfterFees !== null && ` ${percent(s.resultAfterFees)}`}
                    </span>
                    <span className="block">
                      Entry {s.entry}, stop {s.currentStop ?? s.stop}, targets {s.targets.join(" / ")}
                    </span>
                    <span className="block text-sm text-neutral-600">
                      <Time at={new Date(s.createdAt)} />
                    </span>
                  </a>
                </li>
              ),
          )}
        </ul>
        {nextCursor && (
          <a href={`/admin/signals?tab=${status}&cursor=${nextCursor}`} className="underline">
            Older signals
          </a>
        )}
        <section className="border-t border-neutral-300 pt-4 text-sm">
          <p>Last compared with the market: {checkedAt ? <Time at={checkedAt} /> : "never"}</p>
          <p role="status" className="font-bold">
            {check.ok ? `Log intact: ${check.entries} entries.` : `PROBLEM at entry ${check.brokenAt}: ${check.reason}.`}
          </p>
          {check.ok && check.headHash && (
            <p>
              Latest hash (post this somewhere public each week, it proves the log so far without showing any signal):
              <code className="block break-all">{check.headHash}</code>
            </p>
          )}
        </section>
      </main>
    </>
  );
}
