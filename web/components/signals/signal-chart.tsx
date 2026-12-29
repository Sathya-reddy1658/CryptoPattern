"use client";

import { useEffect, useState } from "react";
import { LiveChart, type ChartData } from "@/components/chart/live-chart";
import type { Candle, FullSignal, SignalEventKind } from "@/lib/contracts";
import { getCandles } from "@/lib/ui/api";
import { priceText, windowFor, type SignalWords } from "@/lib/ui/signals";

type Loaded = { candles: Candle[]; step: number; from: number } | "failed" | null;

/** The real candles around a signal, with its plan drawn on them. */
export function SignalChart({ signal, words, names, events, example, replay, size }: { signal: FullSignal; words: SignalWords; names: { entry: string; stop: string }; events: Record<SignalEventKind, string>; example: string; replay?: string; size?: string }) {
  const [got, setGot] = useState<Loaded>(null);
  useEffect(() => {
    let gone = false;
    const w = windowFor(signal, Date.now());
    getCandles({ symbol: signal.symbol, interval: w.interval, from: Math.floor(w.from), to: Math.ceil(w.to) }).then(
      (r) => !gone && setGot(r.candles.length > 3 ? { candles: r.candles, step: w.step, from: w.from } : "failed"),
      () => !gone && setGot("failed"),
    );
    return () => {
      gone = true;
    };
  }, [signal]);
  const box = size ?? "h-72 md:h-96";
  if (got === null || got === "failed")
    return (
      <p role="status" className={`grid place-items-center bg-white/[0.04] px-6 text-center text-muted ${box}`}>
        {got ? words.noChart : words.loadingChart}
      </p>
    );
  const last = got.candles.length - 1;
  const spot = (iso: string) => {
    const t = Date.parse(iso);
    const i = got.candles.findIndex((c) => c.openTime + got.step > t);
    return i === -1 ? last : i;
  };
  const start = spot(signal.createdAt);
  const [entry, stop] = [Number(signal.entry), Number(signal.stop)];
  const far = Number(signal.targets[2]);
  const long = signal.direction === "long";
  const short: Partial<Record<SignalEventKind, string>> = { entry: names.entry, stopped: names.stop, tp1: "TP1", tp2: "TP2", tp3: "TP3" };
  const room = got.candles.length / 5;
  const seen = new Set<number>();
  const data: ChartData = {
    candles: got.candles,
    levels: [
      { price: stop, label: `${names.stop} ${priceText(signal.stop)}`, tone: "down", from: start },
      { price: entry, label: `${names.entry} ${priceText(signal.entry)}`, tone: "gold", from: start },
      ...signal.targets.map((t, i) => ({ price: Number(t), label: `TP${i + 1} ${priceText(t)}`, tone: "up" as const, from: start })),
    ],
    zones: [
      { low: Math.min(entry, stop), high: Math.max(entry, stop), from: start, tone: "down" },
      { low: Math.min(entry, far), high: Math.max(entry, far), from: start, tone: "up" },
    ],
    // Words close together would print on top of each other, so the later event wins.
    marks: signal.events
      .filter((e) => e.price !== null)
      .reverse()
      .map((e) => ({ at: spot(e.at), text: short[e.kind] ?? events[e.kind], below: long ? e.kind === "entry" || e.kind === "stopped" : e.kind !== "entry" && e.kind !== "stopped" }))
      .filter((m) => ![...seen].some((x) => Math.abs(x - m.at) < room) && seen.add(m.at)),
    alt: `${signal.symbol} ${signal.direction}. ${names.entry} ${signal.entry}, ${names.stop} ${signal.stop}, TP ${signal.targets.join(", ")}. ${signal.events.map((e) => events[e.kind]).join(", ")}.`,
    tag: signal.example ? example : words.real,
  };
  return <LiveChart {...data} replay={replay} once size={box} />;
}
