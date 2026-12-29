import { notFound } from "next/navigation";
import { z } from "zod";
import type { FullBreakdown, FullSignal, SignalEvent } from "@/lib/contracts";
import { adminPage } from "@/server/admin/page";
import { ownBreakdown } from "@/server/breakdowns/breakdowns";
import { getCandles, INTERVAL_MS } from "@/server/market/candles";
import type { MarketSymbol } from "@/server/market/symbols";
import { keepFresh } from "@/server/signals/tracker";
import { getSignal } from "@/server/signals/view";
import { AdminHeader, Confirm, Field, percent, Submit, TextArea, Time } from "../../ui";
import { Chart, levelsOf } from "../chart";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

const EVENTS: Record<SignalEvent["kind"], string> = {
  created: "Posted",
  entry: "Entry reached",
  tp1: "TP1 hit",
  tp2: "TP2 hit",
  tp3: "TP3 hit, finished",
  stopped: "Stop hit",
  breakeven: "Rest closed at entry",
  trailing_stop: "Rest closed at TP1",
  closed_early: "Closed early",
  cancelled: "Cancelled",
  expired: "Entry not reached in time",
  note: "Note",
};

/** From a little before it was posted until now, or until a little after it finished. */
function candlesAround(s: FullSignal) {
  const step = INTERVAL_MS[s.timeframe];
  const until = s.closedAt ? Date.parse(s.closedAt) + 10 * step : Date.now();
  const from = Math.max(Date.parse(s.createdAt) - 40 * step, until - 160 * step);
  return getCandles(s.symbol as MarketSymbol, s.timeframe, from, until).catch(() => []);
}

function ActionForm({ id, action, title, hint, label }: { id: string; action: string; title: string; hint?: string; label: string }) {
  return (
    <details className="rounded border border-neutral-500 p-3">
      <summary className="cursor-pointer font-bold">{title}</summary>
      <form method="post" action={`/api/admin/signals/${action}`} className="mt-3 space-y-3">
        {hint && <p>{hint}</p>}
        <input type="hidden" name="signalId" value={id} />
        <Field label={label} name="text" minLength={3} maxLength={1000} required />
        <Confirm />
        <Submit>{title}</Submit>
      </form>
    </details>
  );
}

function BreakdownForm({ id, saved }: { id: string; saved: FullBreakdown | null }) {
  return (
    <details id="breakdown" open={saved !== null} className="rounded border border-neutral-500 p-3">
      <summary className="cursor-pointer font-bold">{saved ? "Change the breakdown" : "Write a breakdown"}</summary>
      <form method="post" action="/api/admin/breakdowns/save" className="mt-3 space-y-3">
        <p>A lesson from this trade, for visitors. You can change it later.</p>
        <input type="hidden" name="signalId" value={id} />
        <Field label="Title" name="title" minLength={3} maxLength={120} defaultValue={saved?.title} required />
        <TextArea label="The plan: why this trade?" name="plan" minLength={3} maxLength={3000} defaultValue={saved?.plan} required />
        <TextArea label="What happened?" name="whatHappened" minLength={3} maxLength={3000} defaultValue={saved?.whatHappened} required />
        <TextArea label="What to learn from it" name="takeaway" minLength={3} maxLength={3000} defaultValue={saved?.takeaway} required />
        <Field
          label="Lesson that explains it (optional)"
          hint="Its page name, for example breakouts-and-retests"
          name="lessonSlug"
          maxLength={120}
          defaultValue={saved?.lessonSlug ?? ""}
        />
        <Submit>{saved ? "Save changes" : "Publish breakdown"}</Submit>
      </form>
    </details>
  );
}

export default async function SignalPage({ params }: PageProps<"/admin/signals/[id]">) {
  await adminPage("/admin/signals/[id]");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await keepFresh();
  const s = await getSignal(id, { seesAll: true });
  if (!s || s.locked) notFound();

  const [candles, breakdown] = await Promise.all([candlesAround(s), ownBreakdown(id)]);
  return (
    <>
      <AdminHeader title={`${s.example ? "[Example] " : ""}${s.coin} ${s.direction}: ${s.status}`} />
      <main className="max-w-2xl space-y-6">
        {s.resultAfterFees !== null && <p className="text-xl font-bold">Result after fees: {percent(s.resultAfterFees)}</p>}
        <Chart candles={candles} levels={levelsOf(s.entry, s.stop, s.targets)} label={`${s.coin} ${s.timeframe} chart with entry, stop and targets`} />
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 [&_dd]:font-medium">
          <dt>Entry</dt>
          <dd>{s.fillPrice && s.fillPrice !== s.entry ? `${s.entry} (filled at ${s.fillPrice})` : s.entry}</dd>
          <dt>First stop</dt>
          <dd>{s.stop}</dd>
          {s.currentStop && <dt>Stop now</dt>}
          {s.currentStop && <dd>{s.currentStop}</dd>}
          <dt>Targets</dt>
          <dd>{s.targets.join(" / ")}</dd>
          <dt>Market when posted</dt>
          <dd>{s.marketPriceAtPost ?? "not available"}</dd>
          {s.status === "waiting" && <dt>Ends if not entered by</dt>}
          {s.status === "waiting" && (
            <dd>
              <Time at={new Date(s.expiresAt)} />
            </dd>
          )}
          {s.pattern && <dt>Pattern</dt>}
          {s.pattern && <dd>{s.pattern}</dd>}
        </dl>
        <p className="whitespace-pre-wrap">{s.reason}</p>

        <section>
          <h2 className="text-xl font-bold">What happened</h2>
          <ol className="divide-y divide-neutral-300">
            {s.events.map((e) => (
              <li key={e.sequence} className="py-2">
                <span className="font-medium">{EVENTS[e.kind]}</span>
                {e.price && ` at ${e.price}`}
                {e.closedShare > 0 && `, closed ${e.closedShare * 100}%`}
                {e.unclear && " (order unclear, stop counted)"}
                {e.text && <span className="block whitespace-pre-wrap">{e.text}</span>}
                <span className="block text-sm text-neutral-600">
                  <Time at={new Date(e.at)} />, log entry {e.sequence}, <code title={e.hash}>{e.hash.slice(0, 12)}</code>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-3">
          {s.status === "waiting" && <ActionForm id={id} action="cancel" title="Cancel signal" label="Why?" />}
          {["active", "tp1", "tp2"].includes(s.status) && (
            <ActionForm
              id={id}
              action="close"
              title="Close early"
              label="Why?"
              hint="Everything still open is closed at the live market price, which the server fetches itself."
            />
          )}
          <ActionForm id={id} action="note" title="Add a note" label="Note (visitors can read it)" />
          {s.closedAt && <BreakdownForm id={id} saved={breakdown} />}
        </section>
      </main>
    </>
  );
}
