"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/contracts";
import { getSignals } from "@/lib/ui/api";
import type { LoggedSignal } from "@/lib/ui/backend-types";
import { shortDate } from "@/lib/ui/i18n";

const copy = {
  en: {
    sample: "Sample rows for checking the layout. These are not real trades.",
    loading: "Loading the log",
    error: "The log did not load. Refresh the page to try again.",
    empty: "The log is empty.",
    open: "Open",
    exitNo: (n: number) => `entry no. ${n}`,
    unchecked: "price not verified",
    far: "over 1% from market",
    head: ["No.", "Coin", "Side", "Entry", "Stop", "Targets", "Exit", "After fees", "Logged", "Reason", "Fingerprint"],
    count: (all: number, open: number) => `${all} calls, ${open} still open. Every call is here, newest first. Closing a call takes the next number, shown under its exit price.`,
  },
  hinglish: {
    sample: "Yeh sirf layout check karne ke sample rows hain. Asli trades nahi.",
    loading: "Log aa raha hai",
    error: "Log load nahi hua. Page refresh karke dekho.",
    empty: "Log khaali hai.",
    open: "Open",
    exitNo: (n: number) => `entry no. ${n}`,
    unchecked: "price verify nahi hua",
    far: "market se 1% se zyada door",
    head: ["No.", "Coin", "Side", "Entry", "Stop", "Targets", "Exit", "Fees ke baad", "Kab likha", "Reason", "Fingerprint"],
    count: (all: number, open: number) => `${all} calls, ${open} abhi open. Har call yahan hai, nayi sabse upar. Call close hone par agla number lagta hai, jo exit price ke neeche likha hai.`,
  },
};

/** The full log and nothing else. No win rate, on purpose. */
export function SignalLog({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [signals, setSignals] = useState<LoggedSignal[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let gone = false;
    getSignals().then(
      (r) => !gone && setSignals([...r].sort((a, b) => b.sequence - a.sequence)),
      () => !gone && setFailed(true),
    );
    return () => {
      gone = true;
    };
  }, []);

  /** The backend compares each typed price with the live one. Say so when it did not match. */
  const check = (result: string) =>
    result !== "near-market" && <span className="block text-sm text-muted">{result === "far-from-market" ? t.far : t.unchecked}</span>;

  if (failed) return <p role="alert">{t.error}</p>;
  if (!signals) return <p>{t.loading}</p>;
  if (!signals.length) return <p>{t.empty}</p>;
  return (
    <div>
      {process.env.NEXT_PUBLIC_API_MODE !== "live" && <p className="mb-6 rounded-md bg-banner px-4 py-3 font-bold text-on-banner">{t.sample}</p>}
      <p className="num">{t.count(signals.length, signals.filter((s) => s.status === "open").length)}</p>
      <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Signal log">
        <table className="num w-full min-w-[68rem] border-collapse text-left text-base">
          <thead>
            <tr className="border-b-2 border-current">
              {t.head.map((h) => (
                <th key={h} scope="col" className="py-3 pr-4 font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {signals.map((s) => (
              <tr key={s.id} className="border-b border-rule align-top">
                <td className="py-3 pr-4">{s.sequence}</td>
                <td className="py-3 pr-4 font-bold">{s.symbol}</td>
                <td className="py-3 pr-4">{s.direction}</td>
                <td className="py-3 pr-4">
                  {s.entry}
                  {check(s.priceCheck)}
                </td>
                <td className="py-3 pr-4">{s.stop}</td>
                <td className="py-3 pr-4">{s.targets.join(", ")}</td>
                <td className="py-3 pr-4">
                  {s.status === "closed" ? s.exit : t.open}
                  {s.status === "closed" && <span className="block text-sm text-muted">{t.exitNo(s.closeEntry.sequence)}</span>}
                  {s.status === "closed" && check(s.exitPriceCheck)}
                </td>
                <td className="py-3 pr-4 font-bold">{s.status === "closed" ? `${s.resultAfterFees > 0 ? "+" : "−"}${Math.abs(s.resultAfterFees * 100).toFixed(1)}%` : "–"}</td>
                <td className="whitespace-nowrap py-3 pr-4">{shortDate(s.createdAt)}</td>
                <td className="min-w-56 py-3 pr-4">
                  {s.reason}
                  {s.status === "closed" && s.closeNote && <span className="mt-1 block text-muted">{s.closeNote}</span>}
                </td>
                <td className="py-3 font-mono text-sm">{s.hash.slice(0, 14)}{s.status === "closed" && <span className="block">{s.closeEntry.hash.slice(0, 14)}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
