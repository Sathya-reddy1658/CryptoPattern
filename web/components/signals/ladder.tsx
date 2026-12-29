"use client";

import type { FullSignal } from "@/lib/contracts";
import { fill } from "@/lib/ui/fill";
import { isOpen, priceText, targetsHit, type SignalWords } from "@/lib/ui/signals";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The plan as a ladder: stop at one end, targets at the other, and the price climbing between them. */
export function Ladder({ signal, price, names, words, size = "h-72" }: { signal: FullSignal; price: number | null; names: { entry: string; stop: string }; words: SignalWords; size?: string }) {
  const long = signal.direction === "long";
  const hit = targetsHit(signal);
  const stopped = signal.status === "stopped";
  const open = isOpen(signal);
  const rungs = [
    { key: "stop", name: names.stop, value: signal.stop, tone: "text-[var(--down-text)]", done: stopped },
    { key: "entry", name: names.entry, value: signal.entry, tone: "text-gold", done: signal.filledAt !== null },
    ...signal.targets.map((value, i) => ({ key: `tp${i + 1}`, name: `TP${i + 1}`, value, tone: "text-up", done: i < hit })),
  ];
  const all = rungs.map((r) => Number(r.value));
  const [low, high] = [Math.min(...all), Math.max(...all)];
  const y = (v: number) => 92 - ((v - low) / (high - low)) * 84;
  const lastEvent = [...signal.events].reverse().find((e) => e.price !== null);
  const shown = open ? price : lastEvent ? Number(lastEvent.price) : null;
  const at = shown === null ? null : clamp(y(shown), 2, 98);
  const from = y(Number(signal.entry));
  const good = shown !== null && (long ? shown >= Number(signal.entry) : shown <= Number(signal.entry));
  const spots = rungs.map((r) => ({ ...r, at: y(Number(r.value)) })).sort((a, b) => a.at - b.at);
  for (let i = 1; i < spots.length; i++) spots[i].at = Math.max(spots[i].at, spots[i - 1].at + 13);
  return (
    <div className={`num relative ${size}`}>
      <span aria-hidden className="absolute bottom-[4%] left-3 top-[4%] w-1 bg-white/15" />
      {at !== null && signal.filledAt && (
        <span aria-hidden className={`absolute left-3 w-1 transition-all duration-700 ${good ? "bg-up" : "bg-down"}`} style={{ top: `${Math.min(at, from)}%`, height: `${Math.abs(at - from)}%` }} />
      )}
      <dl>
        {spots.map((r) => (
          <div key={r.key} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-3" style={{ top: `${r.at}%` }}>
            <span aria-hidden className={`grid size-7 shrink-0 place-items-center text-sm font-bold ${r.tone} ${r.done ? "bg-current" : "bg-[var(--night-3)] shadow-[inset_0_0_0_2px_currentColor]"}`}>
              {r.done && <span className="text-black">{r.key === "stop" ? "✕" : "✓"}</span>}
            </span>
            <dt className={`w-14 font-semibold ${r.tone}`}>{r.name}</dt>
            <dd className={`font-semibold ${r.key === "stop" && signal.currentStop && signal.currentStop !== signal.stop ? "text-muted line-through" : ""}`}>{priceText(r.value)}</dd>
          </div>
        ))}
      </dl>
      {at !== null && (
        <p className="absolute right-0 -translate-y-1/2 bg-fg px-2.5 py-1 text-base font-bold text-black transition-[top] duration-700" style={{ top: `${at}%` }}>
          <span className="block text-sm font-semibold leading-tight">{open ? words.now : words.last}</span>
          {priceText(shown ?? 0)}
        </p>
      )}
    </div>
  );
}

/** "1.2% to the stop, 2.1% to TP1", from the live price. */
export function Distances({ signal, price, words }: { signal: FullSignal; price: number | null; words: SignalWords }) {
  if (!isOpen(signal) || price === null) return null;
  const gap = (v: string) => `${(Math.abs(Number(v) / price - 1) * 100).toFixed(1)}%`;
  const next = targetsHit(signal);
  const rows: [string, string, string][] =
    signal.status === "waiting"
      ? [[gap(signal.entry), words.toEntry, "text-gold"]]
      : [
          [gap(signal.targets[Math.min(next, 2)]), fill(words.toTarget, { n: Math.min(next, 2) + 1 }), "text-up"],
          [gap(signal.currentStop ?? signal.stop), words.toStop, "text-[var(--down-text)]"],
        ];
  return (
    <p className="num flex flex-wrap gap-x-6 gap-y-1">
      {rows.map(([v, text, tone]) => (
        <span key={text}>
          <strong className={`text-lg ${tone}`}>{v}</strong> {text}
        </span>
      ))}
    </p>
  );
}
