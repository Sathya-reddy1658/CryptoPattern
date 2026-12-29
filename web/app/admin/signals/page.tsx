import { adminPage } from "@/server/admin/page";
import type { ClosePayload, OpenPayload } from "@/server/signals/hash";
import { checkLog, readLog, toSignals } from "@/server/signals/log";
import { AdminHeader, Confirm, Field, Submit, Table, Time } from "../ui";

/** Depends on who is asking, so it is built on every visit. */
export const instant = false;

export default async function SignalsPage() {
  await adminPage("/admin/signals");
  const log = await readLog();
  const check = await checkLog(log);
  const open = toSignals(log).filter((s) => s.status === "open");
  return (
    <>
      <AdminHeader title="Signal log (private)" />
      <main className="space-y-10">
        <section>
          <p role="status" className="font-bold">
            {check.ok
              ? `Log intact: ${check.entries} entries.`
              : `PROBLEM at entry ${check.brokenAt}: ${check.reason}.`}
          </p>
          {check.ok && check.headHash && (
            <p>
              Latest hash (post this somewhere public each week, it proves the log so far without showing any call):
              <code className="block break-all">{check.headHash}</code>
            </p>
          )}
        </section>

        <form method="post" action="/api/admin/signals/open" className="max-w-xl space-y-3">
          <h2 className="text-xl font-bold">Record a new call</h2>
          <p>Record it when you make it. The server sets the time and saves the live market price next to yours.</p>
          <Field label="Coin pair" name="symbol" placeholder="BTCUSDT" required />
          <fieldset className="flex gap-6">
            <legend className="font-medium">Direction</legend>
            <label>
              <input type="radio" name="direction" value="long" required /> Long
            </label>
            <label>
              <input type="radio" name="direction" value="short" /> Short
            </label>
          </fieldset>
          <Field label="Entry price" name="entry" inputMode="decimal" required />
          <Field label="Stop price" name="stop" inputMode="decimal" required />
          <Field label="Targets" hint="Nearest first, separated by commas" name="targets" required />
          <label className="block">
            <span className="font-medium">Reason</span>
            <textarea name="reason" rows={4} required minLength={10} maxLength={2000} className="mt-1 w-full rounded border border-neutral-500 p-2" />
          </label>
          <Confirm />
          <Submit>Save forever</Submit>
        </form>

        <section>
          <h2 className="text-xl font-bold">Open calls ({open.length})</h2>
          {open.map((s) => (
            <details key={s.id} className="border-t border-neutral-300 py-3">
              <summary className="cursor-pointer">
                #{s.sequence} {s.symbol} {s.direction}, entry {s.entry}, stop {s.stop}, targets {s.targets.join(", ")}
              </summary>
              <form method="post" action="/api/admin/signals/close" className="mt-3 max-w-xl space-y-3">
                <input type="hidden" name="signalId" value={s.id} />
                <Field label="Exit price" hint="Closed in parts? Use the average." name="exit" inputMode="decimal" required />
                <Field
                  label="Total fees, in percent"
                  hint="Entry and exit fees together, plus funding, as a share of the position. For example 0.15"
                  name="feesPercent"
                  inputMode="decimal"
                  required
                />
                <Field label="Note (optional)" name="note" maxLength={1000} />
                <Confirm />
                <Submit>Close this call</Submit>
              </form>
            </details>
          ))}
        </section>

        <section>
          <h2 className="text-xl font-bold">Every entry</h2>
          <Table head={["#", "Time", "Entry", "Hash"]}>
            {log.toReversed().map((e) => (
              <tr key={e.sequence} id={`entry-${e.sequence}`}>
                <td>{e.sequence}</td>
                <td>
                  <Time at={e.createdAt} />
                </td>
                <td className="whitespace-pre-wrap">{describe(e.kind, e.payload)}</td>
                <td>
                  <code title={e.hash}>{e.hash.slice(0, 12)}</code>
                </td>
              </tr>
            ))}
          </Table>
        </section>
      </main>
    </>
  );
}

const CHECKS = {
  "near-market": "close to the market",
  "far-from-market": "FAR FROM MARKET",
  "not-verified": "PRICE NOT VERIFIED",
};

const describeCheck = ({ marketPrice, priceCheck }: OpenPayload | ClosePayload) =>
  marketPrice === null ? CHECKS[priceCheck] : `Market price then: ${marketPrice} (${CHECKS[priceCheck]})`;

function describe(kind: "open" | "close", payload: OpenPayload | ClosePayload) {
  if (kind === "open") {
    const p = payload as OpenPayload;
    return `OPEN ${p.symbol} ${p.direction}: entry ${p.entry}, stop ${p.stop}, targets ${p.targets.join(", ")}\n${describeCheck(p)}\n${p.reason}`;
  }
  const p = payload as ClosePayload;
  const percent = (Number(p.resultAfterFees) * 100).toFixed(2);
  return `CLOSE at ${p.exit}: ${percent}% after ${(Number(p.feesRate) * 100).toFixed(2)}% fees, no leverage\n${describeCheck(p)}\n${p.note}`;
}
