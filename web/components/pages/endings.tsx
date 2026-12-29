"use client";

import { useState } from "react";
import { LiveChart } from "@/components/chart/live-chart";
import type { Locale } from "@/lib/contracts";
import { rupees } from "@/lib/ui/i18n";
import { walkThrough } from "@/lib/ui/walk";

const [ENTRY, STOP, TP1, TP2, TP3] = [60_000, 58_800, 61_200, 62_400, 64_200];
const SIZE = 22_700;
const FEES = 0.002;
/** Rupees after fees when half, a quarter and a quarter are closed at these prices. */
const after = (a: number, b: number, c: number) => SIZE * ((a * 0.5 + b * 0.25 + c * 0.25) / ENTRY - 1 - FEES);
const run = [59_600, 60_400, 59_700];
const endings = [
  { id: "stop", path: [...run, 60_300, 59_300, 58_700], money: after(STOP, STOP, STOP) },
  { id: "entry", path: [...run, 60_600, 61_300, 60_500, 59_950], money: after(TP1, ENTRY, ENTRY) },
  { id: "tp2", path: [...run, 61_350, 60_800, 62_500, 61_600, 61_150], money: after(TP1, TP2, TP1) },
  { id: "tp3", path: [...run, 61_350, 60_900, 62_550, 62_000, 64_300], money: after(TP1, TP2, TP3) },
] as const;

const words = {
  en: { stop: "Straight to the stop", entry: "TP1, then back to entry", tp2: "TP1, TP2, then back to TP1", tp3: "All three targets", tag: "Example, made-up prices", size: "₹22,700 in the trade, fees taken off", entryName: "Entry", replay: "Replay", stopName: "Stop" },
  hinglish: { stop: "Seedha stop par", entry: "TP1, phir wapas entry", tp2: "TP1, TP2, phir wapas TP1", tp3: "Teeno target", tag: "Example, banaye hue price", size: "Trade mein ₹22,700, fees kaat ke", entryName: "Entry", replay: "Phir se chalao", stopName: "Stop" },
};

/** One signal, four ways it can end. Pick an ending and watch it. */
export function Endings({ locale }: { locale: Locale }) {
  const t = words[locale];
  const [id, setId] = useState<(typeof endings)[number]["id"]>("entry");
  const e = endings.find((x) => x.id === id) ?? endings[0];
  const n = (v: number) => v.toLocaleString("en-US");
  return (
    <div>
      <div role="group" className="grid gap-2 sm:grid-cols-2">
        {endings.map((x) => (
          <button key={x.id} type="button" className="chip num flex items-center justify-between gap-3 text-left" aria-pressed={id === x.id} onClick={() => setId(x.id)}>
            {t[x.id]}
          </button>
        ))}
      </div>
      <p className="mt-6" aria-live="polite">
        <span className={`display num block text-5xl ${e.money < 0 ? "text-[var(--down-text)]" : "text-up"}`}>
          {e.money > 0 ? "+" : ""}
          {rupees(e.money)}
        </span>
        <span className="text-muted">{t.size}</span>
      </p>
      <LiveChart
        key={id}
        className="mt-5"
        candles={walkThrough([...e.path], 5, 11)}
        levels={[
          { price: STOP, label: `${t.stopName} ${n(STOP)}`, tone: "down" },
          { price: ENTRY, label: `${t.entryName} ${n(ENTRY)}`, tone: "gold" },
          { price: TP1, label: `TP1 ${n(TP1)}`, tone: "up" },
          { price: TP2, label: `TP2 ${n(TP2)}`, tone: "up" },
          { price: TP3, label: `TP3 ${n(TP3)}`, tone: "up" },
        ]}
        alt={`${t[id]}: ${rupees(e.money)}`}
        tag={t.tag}
        replay={t.replay}
        once
      />
    </div>
  );
}
